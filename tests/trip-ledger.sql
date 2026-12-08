-- Run after all migrations on a disposable Supabase/Postgres database.
-- This test rolls back its fixtures. For plain Postgres, bootstrap auth first.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('10000000-0000-0000-0000-000000000001', 'owner@example.test', '{}'),
  ('10000000-0000-0000-0000-000000000002', 'guest@example.test', '{}');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
insert into public.trips (id, name) values ('20000000-0000-0000-0000-000000000001', 'Ledger test');

reset role;
-- Date fixtures use the same calendar as the ledger. Backdate the owner's membership.
set local session_replication_role = replica;
update public.trip_members set joined_at = now() - interval '5 days'
where trip_id = '20000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
set local role authenticated;

do $$
declare
  trip constant uuid := '20000000-0000-0000-0000-000000000001';
  owner_id constant uuid := '10000000-0000-0000-0000-000000000001';
  guest_id constant uuid := '10000000-0000-0000-0000-000000000002';
  equal_expense_id constant uuid := '30000000-0000-0000-0000-000000000001';
  old_expense_id constant uuid := '30000000-0000-0000-0000-000000000002';
  weighted_expense_id constant uuid := '30000000-0000-0000-0000-000000000003';
  exact_expense_id constant uuid := '30000000-0000-0000-0000-000000000004';
  day constant date := (now() at time zone 'Asia/Kolkata')::date;
  initial_stops constant jsonb := '[{"name":"Start","latitude":25.61,"longitude":85.14,"mode_to_next":"cab"},{"name":"End"}]';
  invite_code text;
  first_invite text;
  pinned_stop uuid;
  both_people jsonb := jsonb_build_array(jsonb_build_object('user_id', owner_id, 'weight', 1),
    jsonb_build_object('user_id', guest_id, 'weight', 2));
begin
  first_invite := public.create_trip_invite(trip, false);
  invite_code := public.create_trip_invite(trip, true);
  assert invite_code <> first_invite;
  assert public.save_trip_route(trip, 0, initial_stops) = 1;
  assert (select transport_mode = 'cab' from public.route_legs where trip_id = trip);

  perform set_config('request.jwt.claim.sub', guest_id::text, true);
  assert public.get_trip_ledger(trip) is null;
  assert not exists (select 1 from public.get_trip_invite(first_invite));
  assert exists (select 1 from public.get_trip_invite(invite_code) where not is_member);
  begin
    perform public.save_trip_route(trip, 1, initial_stops);
    raise exception 'Non-member saved a route';
  exception when insufficient_privilege then null;
  end;
  assert public.join_trip_with_code(invite_code) = trip;
  assert public.join_trip_with_code(invite_code) = trip;
  assert (select count(*) = 1 from public.trip_members where trip_id = trip and user_id = guest_id);
  begin
    perform public.create_trip_invite(trip, true);
    raise exception 'Member replaced the invite';
  exception when insufficient_privilege then null;
  end;
  assert public.save_trip_route(trip, 1, initial_stops) = 2;
  begin
    perform public.save_trip_route(trip, 1, initial_stops);
    raise exception 'Stale route save succeeded';
  exception when sqlstate 'TS409' then null;
  end;

  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  begin
    perform public.record_trip_expense(old_expense_id, trip, owner_id, 'Before guest joined', 101,
      'food', day - 1, 'equal', both_people);
    raise exception 'Late joiner was charged for an earlier expense';
  exception when invalid_parameter_value then null;
  end;
  assert public.record_trip_expense(old_expense_id, trip, owner_id, 'Before guest joined', 101,
    'food', day - 1, 'equal', jsonb_build_array(both_people -> 0)) = old_expense_id;
  assert public.record_trip_expense(equal_expense_id, trip, owner_id, 'Equal split', 101,
    'food', day, 'equal', both_people) = equal_expense_id;
  assert public.record_trip_expense(equal_expense_id, trip, owner_id, 'Equal split', 101,
    'food', day, 'equal', both_people) = equal_expense_id;
  assert (select share_paise = 51 from public.expense_shares where expense_id = equal_expense_id and user_id = owner_id);
  select id into pinned_stop from public.trip_stops where trip_id = trip and sort_order = 0;
  assert public.record_trip_expense(weighted_expense_id, trip, owner_id, 'Weighted split', 100,
    'food', day, 'shares', both_people, p_stop_id => pinned_stop) = weighted_expense_id;
  assert (select latitude = 25.61 and location_name = 'Start' from public.expenses where id = weighted_expense_id);
  assert public.save_trip_route(trip, 2, '[{"name":"New start"},{"name":"New end"}]') = 3;
  assert (select stop_id is null and latitude = 25.61 from public.expenses where id = weighted_expense_id);
  assert (select share_paise = 67 from public.expense_shares s where s.expense_id = weighted_expense_id and s.user_id = guest_id);
  begin
    perform public.record_trip_expense(exact_expense_id, trip, owner_id, 'Wrong exact sum', 101,
      'food', day, 'exact', both_people);
    raise exception 'Invalid exact split succeeded';
  exception when invalid_parameter_value then null;
  end;
  assert public.record_trip_expense(exact_expense_id, trip, owner_id, 'Exact split', 3,
    'food', day, 'exact', both_people) = exact_expense_id;
  assert (select share_paise = 2 from public.expense_shares s where s.expense_id = exact_expense_id and s.user_id = guest_id);
  begin
    update public.expense_shares set share_paise = 0 where user_id = guest_id;
    raise exception 'Direct share update succeeded';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', guest_id::text, true);
  update public.trip_members set left_at = now() where trip_id = trip and user_id = guest_id and left_at is null;
  assert public.get_trip_ledger(trip) is null;
  begin
    perform public.record_trip_expense(gen_random_uuid(), trip, guest_id, 'Former member write', 1,
      'food', day, 'equal', jsonb_build_array(both_people -> 1));
    raise exception 'Former member recorded an expense';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  assert (select count(*) = 3 from public.expense_shares where trip_id = trip and user_id = guest_id);
  insert into public.settlements (trip_id, from_user_id, to_user_id, amount_paise, settled_on)
    values (trip, guest_id, owner_id, 50, day);
  assert jsonb_array_length(public.get_trip_ledger(trip) -> 'settlements') = 1;
  assert jsonb_array_length(public.get_trip_ledger(trip) -> 'expenses') = 4;
  set constraints all immediate;
end
$$;

-- Move the departure to yesterday to simulate a new expense after the member left.
reset role;
set local session_replication_role = replica;
update public.trip_members
set joined_at = now() - interval '2 days', left_at = now() - interval '1 day'
where user_id = '10000000-0000-0000-0000-000000000002';
set local session_replication_role = origin;
set local role authenticated;

do $$
begin
  begin
    perform public.record_trip_expense(gen_random_uuid(), '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001', 'After guest left', 101, 'food',
      (now() at time zone 'Asia/Kolkata')::date, 'equal',
      '[{"user_id":"10000000-0000-0000-0000-000000000002"}]');
    raise exception 'Early leaver was charged after departure';
  exception when invalid_parameter_value then null;
  end;
end
$$;

rollback;
