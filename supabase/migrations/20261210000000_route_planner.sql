-- =============================================================================
-- TripSplit — Migration 004: multi-stop route planner
-- =============================================================================
--
-- HOW TO APPLY (manually, once, AFTER migrations 001–003):
--   Supabase Dashboard → SQL Editor → New query → paste this whole file → Run.
--   It runs in one transaction: if anything fails, nothing changes.
--
-- WHAT IT ADDS (additive: no existing table, column, policy or row is changed)
--   * transport_mode gains the value 'cab'. Existing values cover the other
--     modes: car, bus, train, flight, motorbike (bike/two-wheeler), walk.
--   * trip_stops gains address, arrival_time and departure_time (all optional;
--     the existing arrival_date / departure_date columns are kept as they are).
--   * route_legs: at most one leg leaves and one leg enters each stop, so a
--     route can never contain duplicate legs.
--   * public.trip_routes: one row per trip holding a revision number. Every
--     save bumps it, so two people saving at once can't silently overwrite each
--     other, and it is published to Supabase Realtime so open planners refresh.
--   * public.save_trip_route(trip_id, expected_revision, stops): saves the WHOLE
--     route (ordered stops + the travel mode of each leg) in ONE transaction.
--     Either every stop and leg is saved, or nothing is. A leg between two stops
--     that are still next to each other is kept (same row, same mode); legs that
--     no longer connect consecutive stops are removed; new ones are created.
--
-- REORDERING
--   trip_stops has unique (trip_id, sort_order) DEFERRABLE INITIALLY DEFERRED
--   (migration 001), so positions may clash briefly while the function rewrites
--   them; uniqueness is checked once, at commit.
--
-- IF IT FAILS
--   If route_legs already contained duplicate legs, the new unique rules can't
--   be added and the whole migration is rolled back (nothing changes).
--
-- WHO CAN EDIT
--   Any ACTIVE member of the trip (decided for collaborative planning). The
--   function checks membership itself from auth.uid(). The existing table
--   policies on trip_stops / route_legs are unchanged and still apply to any
--   direct table access; the app writes routes only through this function.
--
-- KEPT HISTORY
--   Stops that remain in the route keep their id, so expenses linked to them
--   stay linked. If a stop is removed, the existing foreign key only clears
--   expenses.stop_id (ON DELETE SET NULL): expenses themselves are never deleted.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Travel mode: cab
-- -----------------------------------------------------------------------------
-- (Allowed inside a transaction on PostgreSQL 12+. The new value is only used
-- by the function below at run time, after this transaction commits.)
alter type public.transport_mode add value if not exists 'cab' after 'car';

-- -----------------------------------------------------------------------------
-- 1b. Stop details: address and planned times; no duplicate legs
-- -----------------------------------------------------------------------------
-- Times are local wall-clock times at the stop (no time zone), paired with the
-- existing dates. A time needs its date.
alter table public.trip_stops
  add column address text check (address is null or char_length(address) <= 300),
  add column arrival_time time,
  add column departure_time time,
  add constraint trip_stops_arrival_time_needs_date check (arrival_time is null or arrival_date is not null),
  add constraint trip_stops_departure_time_needs_date check (departure_time is null or departure_date is not null),
  add constraint trip_stops_times_in_order check (
    arrival_date is null or departure_date is null or departure_date > arrival_date
    or arrival_time is null or departure_time is null or departure_time >= arrival_time
  );

grant insert (address, arrival_time, departure_time) on public.trip_stops to authenticated;
grant update (address, arrival_time, departure_time) on public.trip_stops to authenticated;

alter table public.route_legs
  add constraint route_legs_one_outgoing_per_stop unique (trip_id, from_stop_id),
  add constraint route_legs_one_incoming_per_stop unique (trip_id, to_stop_id);

-- -----------------------------------------------------------------------------
-- 2. Route revision (conflict detection + realtime signal)
-- -----------------------------------------------------------------------------
create table public.trip_routes (
  trip_id    uuid primary key references public.trips (id) on delete cascade,
  revision   integer not null default 0 check (revision >= 0),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index trip_routes_updated_by_idx on public.trip_routes (updated_by);
comment on table public.trip_routes is 'Revision counter per trip route. Written only by save_trip_route().';

alter table public.trip_routes enable row level security;
revoke all on table public.trip_routes from anon, authenticated;
grant select on table public.trip_routes to authenticated;

create policy "Routes: members can view"
  on public.trip_routes for select to authenticated
  using (private.is_trip_member(trip_id));

-- Realtime: members with an open planner hear about saves (RLS still decides who receives them).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.trip_routes;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Save the whole route atomically
-- -----------------------------------------------------------------------------
-- p_stops: ordered JSON array. Each element:
--   { "id": uuid | null (null = new stop), "name": text, "latitude": number | null,
--     "longitude": number | null, "arrival_date": "YYYY-MM-DD" | null,
--     "departure_date": "YYYY-MM-DD" | null, "arrival_time": "HH:MM" | null,
--     "departure_time": "HH:MM" | null, "address": text | null, "notes": text | null,
--     "mode_to_next": transport_mode (travel mode of the leg to the NEXT stop) }
-- Returns the new revision.
create function public.save_trip_route(p_trip_id uuid, p_expected_revision integer, p_stops jsonb)
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_revision integer;
  v_count integer;
  v_stop jsonb;
  v_position bigint;
  v_keep uuid[] := '{}';
  v_id uuid;
  v_name text;
  v_latitude numeric;
  v_longitude numeric;
  v_arrival date;
  v_departure date;
  v_arrival_time time;
  v_departure_time time;
  v_address text;
  v_notes text;
  v_mode text;
  v_ids uuid[] := '{}';
  v_modes text[] := '{}';
  v_i integer;
begin
  if v_uid is null then
    raise exception 'Sign in to edit the route.' using errcode = '42501';
  end if;
  if not private.is_trip_member(p_trip_id) then
    raise exception 'Only members of this trip can change its route.' using errcode = '42501';
  end if;
  if p_stops is null or jsonb_typeof(p_stops) <> 'array' then
    raise exception 'The route must be a list of stops.' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_stops);
  if v_count < 2 then
    raise exception 'A route needs at least a start and an end stop.' using errcode = '22023';
  end if;
  if v_count > 50 then
    raise exception 'A route can have at most 50 stops.' using errcode = '22023';
  end if;

  -- One save at a time per trip, and only on top of the version the editor loaded.
  insert into public.trip_routes (trip_id) values (p_trip_id) on conflict (trip_id) do nothing;
  select r.revision into v_revision from public.trip_routes r where r.trip_id = p_trip_id for update;
  if v_revision is distinct from p_expected_revision then
    raise exception 'Someone else changed this route a moment ago. Reload to see their changes, then try again.'
      using errcode = 'TS409';
  end if;

  -- Existing stops must belong to this trip and appear only once.
  for v_stop in select value from jsonb_array_elements(p_stops) loop
    if jsonb_typeof(v_stop) <> 'object' then
      raise exception 'Each stop must be an object.' using errcode = '22023';
    end if;
    if jsonb_typeof(v_stop -> 'id') = 'string' then
      v_id := (v_stop ->> 'id')::uuid;
      if v_id = any (v_keep) then
        raise exception 'A stop appears twice in the route.' using errcode = '22023';
      end if;
      if not exists (select 1 from public.trip_stops s where s.id = v_id and s.trip_id = p_trip_id) then
        raise exception 'A stop in this route was removed by someone else. Reload, then try again.'
          using errcode = 'TS409';
      end if;
      v_keep := v_keep || v_id;
    end if;
  end loop;

  -- Stops no longer in the route are removed (their legs go with them: ON DELETE CASCADE).
  delete from public.trip_stops s where s.trip_id = p_trip_id and not (s.id = any (v_keep));

  -- Write stops in order (sort_order uniqueness is checked at commit, so reordering is safe).
  for v_stop, v_position in select value, ordinality from jsonb_array_elements(p_stops) with ordinality loop
    v_name := btrim(coalesce(v_stop ->> 'name', ''));
    if char_length(v_name) not between 1 and 120 then
      raise exception 'Stop % needs a name (up to 120 characters).', v_position using errcode = '22023';
    end if;

    v_latitude := round(nullif(v_stop ->> 'latitude', '')::numeric, 6);
    v_longitude := round(nullif(v_stop ->> 'longitude', '')::numeric, 6);
    if (v_latitude is null) <> (v_longitude is null)
       or v_latitude not between -90 and 90
       or v_longitude not between -180 and 180 then
      raise exception 'Stop % has an invalid location.', v_position using errcode = '22023';
    end if;

    v_arrival := nullif(v_stop ->> 'arrival_date', '')::date;
    v_departure := nullif(v_stop ->> 'departure_date', '')::date;
    v_arrival_time := nullif(v_stop ->> 'arrival_time', '')::time;
    v_departure_time := nullif(v_stop ->> 'departure_time', '')::time;
    if (v_arrival_time is not null and v_arrival is null) or (v_departure_time is not null and v_departure is null) then
      raise exception 'Stop %: add a date for each time.', v_position using errcode = '22023';
    end if;
    if v_arrival is not null and v_departure is not null
       and (v_departure < v_arrival
            or (v_departure = v_arrival and v_departure_time < v_arrival_time)) then
      raise exception 'Stop %: departure can’t be before arrival.', v_position using errcode = '22023';
    end if;

    v_address := nullif(btrim(coalesce(v_stop ->> 'address', '')), '');
    if char_length(v_address) > 300 then
      raise exception 'Stop %: the address can be at most 300 characters.', v_position using errcode = '22023';
    end if;

    v_notes := nullif(btrim(coalesce(v_stop ->> 'notes', '')), '');
    if char_length(v_notes) > 1000 then
      raise exception 'Stop %: notes can be at most 1000 characters.', v_position using errcode = '22023';
    end if;

    v_mode := coalesce(nullif(v_stop ->> 'mode_to_next', ''), 'other');
    if v_mode not in ('car', 'cab', 'bus', 'train', 'flight', 'motorbike', 'walk', 'ferry', 'other') then
      raise exception 'Stop %: unknown travel mode.', v_position using errcode = '22023';
    end if;

    if jsonb_typeof(v_stop -> 'id') = 'string' then
      v_id := (v_stop ->> 'id')::uuid;
      update public.trip_stops s
      set name = v_name,
          sort_order = v_position - 1,
          latitude = v_latitude,
          longitude = v_longitude,
          arrival_date = v_arrival,
          departure_date = v_departure,
          arrival_time = v_arrival_time,
          departure_time = v_departure_time,
          address = v_address,
          notes = v_notes
      where s.id = v_id and s.trip_id = p_trip_id;
    else
      insert into public.trip_stops
        (trip_id, name, sort_order, latitude, longitude, arrival_date, departure_date,
         arrival_time, departure_time, address, notes, created_by)
      values
        (p_trip_id, v_name, v_position - 1, v_latitude, v_longitude, v_arrival, v_departure,
         v_arrival_time, v_departure_time, v_address, v_notes, v_uid)
      returning id into v_id;
    end if;

    v_ids := v_ids || v_id;
    v_modes := v_modes || v_mode;
  end loop;

  -- Legs: keep a leg whose two stops are still next to each other (update its mode),
  -- remove every other leg, then add the missing ones. One leg per consecutive pair.
  delete from public.route_legs l
  where l.trip_id = p_trip_id
    and not exists (
      select 1 from generate_series(1, v_count - 1) as g(i)
      where v_ids[g.i] = l.from_stop_id and v_ids[g.i + 1] = l.to_stop_id
    );

  for v_i in 1 .. v_count - 1 loop
    update public.route_legs l
    set transport_mode = v_modes[v_i]::public.transport_mode
    where l.trip_id = p_trip_id and l.from_stop_id = v_ids[v_i] and l.to_stop_id = v_ids[v_i + 1];
    if not found then
      insert into public.route_legs (trip_id, from_stop_id, to_stop_id, transport_mode, created_by)
      values (p_trip_id, v_ids[v_i], v_ids[v_i + 1], v_modes[v_i]::public.transport_mode, v_uid);
    end if;
  end loop;

  update public.trip_routes r
  set revision = r.revision + 1, updated_by = v_uid, updated_at = now()
  where r.trip_id = p_trip_id
  returning r.revision into v_revision;

  perform private.log_activity(p_trip_id, 'route.updated', 'trip', p_trip_id, jsonb_build_object('stops', v_count));
  return v_revision;
end;
$$;

revoke all on function public.save_trip_route(uuid, integer, jsonb) from public, anon;
grant execute on function public.save_trip_route(uuid, integer, jsonb) to authenticated;

commit;
