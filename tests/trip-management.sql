-- Run as local test administrator on a disposable migrated database.
begin;
insert into auth.users (id, email, raw_user_meta_data) values
 ('40000000-0000-0000-0000-000000000001', 'manage-owner@example.test', '{}'),
 ('40000000-0000-0000-0000-000000000002', 'manage-member@example.test', '{}');

set local role authenticated;
set local request.jwt.claim.sub = '40000000-0000-0000-0000-000000000001';
do $$
declare
  trip constant uuid := '50000000-0000-0000-0000-000000000001';
  owner_id constant uuid := '40000000-0000-0000-0000-000000000001';
  member_id constant uuid := '40000000-0000-0000-0000-000000000002';
  invite text;
  changed uuid;
begin
  insert into public.trips (id, name) values (trip, 'Journey');
  invite := public.create_trip_invite(trip, false);
  perform set_config('request.jwt.claim.sub', member_id::text, true);
  perform public.join_trip_with_code(invite);
  update public.profiles set display_name = 'Sam' where id = member_id returning id into changed;
  assert changed = member_id;
  update public.profiles set display_name = 'Wrong' where id = owner_id;
  assert not found;
  update public.trips set name = 'Wrong' where id = trip;
  assert not found;
  delete from public.trips where id = trip;
  assert not found;
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  update public.trips set name = 'Updated journey', origin = 'Delhi' where id = trip returning id into changed;
  assert changed = trip;
  assert (select display_name = 'Sam' from public.profiles where id = member_id);
  perform public.record_trip_expense(gen_random_uuid(), trip, owner_id, 'Lunch', 111, 'food',
    (now() at time zone 'Asia/Kolkata')::date, 'equal', jsonb_build_array(jsonb_build_object('user_id', member_id)));
  delete from public.trips where id = trip returning id into changed;
  assert changed = trip;
  set constraints all immediate;
end
$$;
reset role;
do $$
begin
  assert not exists (select from public.expenses where trip_id = '50000000-0000-0000-0000-000000000001');
  assert not exists (select from public.trip_members where trip_id = '50000000-0000-0000-0000-000000000001');
end
$$;
rollback;
