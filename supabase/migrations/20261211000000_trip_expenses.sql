begin;

-- A date-only expense uses the trip ledger's India calendar. Joining and leaving
-- days both count; the participant picker can narrow the split on those days.
create function public.record_trip_expense(
  p_id uuid, p_trip_id uuid, p_paid_by uuid, p_title text, p_amount_paise bigint,
  p_category public.expense_category, p_spent_on date, p_split_method public.split_method,
  p_participants jsonb, p_location_name text default null, p_notes text default null,
  p_stop_id uuid default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
  v_total bigint;
  v_stop public.trip_stops%rowtype;
begin
  if not private.is_trip_member(p_trip_id) then
    raise exception 'This trip is unavailable.' using errcode = '42501';
  end if;

  -- Serialize retries of the same submission. Existing financial shares are immutable.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text, 0));
  if exists (
    select 1 from public.expenses
    where id = p_id and trip_id = p_trip_id and created_by = auth.uid()
  ) then
    return p_id;
  end if;

  if p_spent_on is null or p_spent_on > (now() at time zone 'Asia/Kolkata')::date
     or p_amount_paise is null or p_amount_paise not between 1 and 100000000000
     or p_split_method is null or jsonb_typeof(p_participants) is distinct from 'array' then
    raise exception 'Enter a valid expense date, amount and split.' using errcode = '22023';
  end if;

  -- Hold existing membership periods steady while validating and writing.
  perform 1 from public.trip_members where trip_id = p_trip_id order by id for share;
  if not private.is_trip_member(p_trip_id) then
    raise exception 'This trip is unavailable.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id and m.user_id = p_paid_by
      and (m.joined_at at time zone 'Asia/Kolkata')::date <= p_spent_on
      and (m.left_at is null or (m.left_at at time zone 'Asia/Kolkata')::date >= p_spent_on)
  ) then
    raise exception 'The payer must have been a member on the expense date.' using errcode = '22023';
  end if;

  select count(*), sum(weight) into v_count, v_total
  from jsonb_to_recordset(p_participants) as p(user_id uuid, weight bigint);

  if v_count = 0 or v_count > 1000 or exists (
    select 1 from jsonb_to_recordset(p_participants) as p(user_id uuid, weight bigint)
    where not exists (
      select 1 from public.trip_members m
      where m.trip_id = p_trip_id and m.user_id = p.user_id
        and (m.joined_at at time zone 'Asia/Kolkata')::date <= p_spent_on
        and (m.left_at is null or (m.left_at at time zone 'Asia/Kolkata')::date >= p_spent_on)
    )
    or (p_split_method = 'exact' and (weight is null or weight not between 0 and 100000000000))
    or (p_split_method = 'shares' and (weight is null or weight not between 1 and 999999))
  ) or (p_split_method = 'exact' and v_total is distinct from p_amount_paise) then
    raise exception 'Choose members from the expense date and enter a valid split.' using errcode = '22023';
  end if;

  if p_stop_id is not null then
    select * into v_stop from public.trip_stops
      where id = p_stop_id and trip_id = p_trip_id and latitude is not null
      for share;
    if not found then
      raise exception 'Choose a trip stop with a map location.' using errcode = '22023';
    end if;
  end if;

  insert into public.expenses (id, trip_id, paid_by, title, amount_paise, category, spent_on,
    split_method, location_name, notes, stop_id, latitude, longitude)
  values (p_id, p_trip_id, p_paid_by, btrim(p_title), p_amount_paise, p_category, p_spent_on,
    p_split_method, coalesce(nullif(btrim(p_location_name), ''), left(v_stop.name, 160)),
    nullif(btrim(p_notes), ''), p_stop_id, v_stop.latitude, v_stop.longitude);

  -- Largest-remainder allocation, with user ID as the stable tie breaker.
  with weights as (
    select user_id, case when p_split_method = 'equal' then 1 else weight end as weight
    from jsonb_to_recordset(p_participants) as p(user_id uuid, weight bigint)
  ), quotas as (
    select user_id, weight, case when p_split_method = 'exact' then weight else
      p_amount_paise * weight / (case when p_split_method = 'equal' then v_count else v_total end)
    end as base,
    case when p_split_method = 'shares' then p_amount_paise * weight % v_total else 0 end as remainder
    from weights
  )
  insert into public.expense_shares (expense_id, trip_id, user_id, share_paise, share_units)
  select p_id, p_trip_id, user_id, base +
    case when row_number() over (order by remainder desc, user_id) <= p_amount_paise - sum(base) over ()
      then 1 else 0 end,
    case when p_split_method = 'shares' then weight end
  from quotas;

  return p_id;
end;
$$;

-- The recording function validates historical payer eligibility. The older
-- active-payer trigger only applies to the direct write path it replaces.
drop trigger expenses_validate on public.expenses;
revoke insert (id, trip_id, paid_by, title, notes, category, amount_paise, split_method, spent_on, stop_id, location_name, latitude, longitude),
       update (paid_by, title, notes, category, amount_paise, split_method, spent_on, stop_id, location_name, latitude, longitude)
  on public.expenses from authenticated;
revoke insert (expense_id, trip_id, user_id, share_paise, share_units),
       update (share_paise, share_units), delete on public.expense_shares from authenticated;

revoke execute on function public.record_trip_expense(uuid, uuid, uuid, text, bigint,
  public.expense_category, date, public.split_method, jsonb, text, text, uuid) from public, anon;
grant execute on function public.record_trip_expense(uuid, uuid, uuid, text, bigint,
  public.expense_category, date, public.split_method, jsonb, text, text, uuid) to authenticated;

-- One snapshot keeps expense shares, historical members and settlements in sync.
create function public.get_trip_ledger(p_trip_id uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'trip', jsonb_build_object('id', t.id, 'name', t.name),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'role', m.role,
        'joined_on', (m.joined_at at time zone 'Asia/Kolkata')::date,
        'left_on', (m.left_at at time zone 'Asia/Kolkata')::date,
        'display_name', coalesce(p.display_name, 'Traveller')) order by m.joined_at, m.id)
      from public.trip_members m left join public.profiles p on p.id = m.user_id
      where m.trip_id = t.id
    ), '[]'::jsonb),
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.sort_order)
      from public.trip_stops s where s.trip_id = t.id and s.latitude is not null
    ), '[]'::jsonb),
    'expenses', coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object('shares', coalesce((
        select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'share_paise', s.share_paise) order by s.user_id)
        from public.expense_shares s where s.expense_id = e.id
      ), '[]'::jsonb)) order by e.spent_on desc, e.created_at desc, e.id)
      from public.expenses e where e.trip_id = t.id
    ), '[]'::jsonb),
    'settlements', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.settled_on desc, s.created_at desc, s.id)
      from public.settlements s where s.trip_id = t.id
    ), '[]'::jsonb)
  )
  from public.trips t where t.id = p_trip_id;
$$;

revoke execute on function public.get_trip_ledger(uuid) from public, anon;
grant execute on function public.get_trip_ledger(uuid) to authenticated;

commit;
