-- =============================================================================
-- TripSplit — Migration 001: initial schema, security and auth wiring
-- =============================================================================
--
-- HOW TO APPLY (manually, once):
--   Supabase Dashboard → SQL Editor → New query → paste this whole file → Run.
--   The script runs inside a single transaction: if anything fails, nothing is
--   applied and you can fix the problem and run it again.
--
-- REQUIRES: PostgreSQL 15+ (all current Supabase projects).
--
-- DESIGN NOTES
--   * Money is stored as BIGINT paise (₹1 = 100 paise). Never floats.
--   * Every public table has Row Level Security enabled. Nothing is readable
--     by the `anon` role; signed-in users see only trips they actively belong to.
--   * RLS helper functions live in the `private` schema, which the Supabase
--     Data API does not expose, so they cannot be called directly from the web.
--     They are SECURITY DEFINER so policies on trip_members don't recurse.
--   * Column-level GRANTs control which columns users may write. Ownership
--     columns (created_by, trip_id, user_id …) can't be changed after insert,
--     which prevents impersonation.
--   * Membership is never deleted: leaving sets left_at, so expense history
--     keeps referring to real people. Rejoining creates a new membership row.
--   * Expense shares are stored as fixed paise amounts at the time the expense
--     is recorded ("historical shares") — they are never recomputed when the
--     member list changes. A deferred constraint guarantees that the shares of
--     an expense always add up to exactly its amount, checked at COMMIT. This
--     means an expense and its shares must be written in ONE transaction (the
--     app will do this through a database function in the expenses milestone).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 0. Private schema for internal functions
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- 1. Enum types
-- -----------------------------------------------------------------------------
create type public.trip_role as enum ('admin', 'member');
create type public.trip_status as enum ('planning', 'active', 'completed', 'archived');
create type public.transport_mode as enum ('flight', 'train', 'bus', 'car', 'motorbike', 'ferry', 'walk', 'other');
create type public.expense_category as enum ('accommodation', 'food', 'transport', 'activities', 'shopping', 'fees', 'other');
create type public.split_method as enum ('equal', 'exact', 'shares');

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- 2.1 profiles — one row per auth user, created automatically on sign-up.
--     Email is deliberately NOT copied here, so trip-mates can't harvest emails.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  avatar_url   text check (avatar_url is null or avatar_url ~ '^https://'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
comment on table public.profiles is 'Public-facing user profile. Visible to the user and people they share an active trip with.';

-- 2.2 trips
create table public.trips (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  description text check (description is null or char_length(description) <= 2000),
  destination text check (destination is null or char_length(destination) <= 120),
  start_date  date,
  end_date    date,
  status      public.trip_status not null default 'planning',
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint trips_dates_in_order check (start_date is null or end_date is null or end_date >= start_date)
);
create index trips_created_by_idx on public.trips (created_by);

-- 2.3 trip_members — membership history with join/exit timestamps.
create table public.trip_members (
  id         uuid primary key default gen_random_uuid(),
  trip_id    uuid not null references public.trips (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete restrict,
  role       public.trip_role not null default 'member',
  invited_by uuid references public.profiles (id) on delete set null,
  joined_at  timestamptz not null default now(),
  left_at    timestamptz,
  created_at timestamptz not null default now(),
  constraint trip_members_left_after_joined check (left_at is null or left_at >= joined_at)
);
-- A person can have only one ACTIVE membership per trip (history rows allowed).
create unique index trip_members_one_active_per_user on public.trip_members (trip_id, user_id) where left_at is null;
-- Speeds up every RLS check ("is the current user an active member of trip X?").
create index trip_members_active_user_idx on public.trip_members (user_id, trip_id) where left_at is null;
create index trip_members_trip_idx on public.trip_members (trip_id);
create index trip_members_user_idx on public.trip_members (user_id);
create index trip_members_invited_by_idx on public.trip_members (invited_by);

-- 2.4 trip_stops — ordered itinerary stops.
create table public.trip_stops (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references public.trips (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  sort_order     integer not null check (sort_order >= 0),
  latitude       numeric(9, 6) check (latitude between -90 and 90),
  longitude      numeric(9, 6) check (longitude between -180 and 180),
  arrival_date   date,
  departure_date date,
  notes          text check (notes is null or char_length(notes) <= 1000),
  created_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint trip_stops_coordinates_pair check ((latitude is null) = (longitude is null)),
  constraint trip_stops_dates_in_order check (arrival_date is null or departure_date is null or departure_date >= arrival_date),
  -- Lets other tables reference (trip_id, id) so a stop can't be linked to the wrong trip.
  constraint trip_stops_trip_id_id_key unique (trip_id, id),
  -- Deferrable so stops can be reordered inside one transaction.
  constraint trip_stops_trip_sort_order_key unique (trip_id, sort_order) deferrable initially deferred
);
create index trip_stops_created_by_idx on public.trip_stops (created_by);

-- 2.5 route_legs — travel between two stops of the SAME trip.
create table public.route_legs (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references public.trips (id) on delete cascade,
  from_stop_id   uuid not null,
  to_stop_id     uuid not null,
  transport_mode public.transport_mode not null default 'other',
  departure_at   timestamptz,
  arrival_at     timestamptz,
  distance_km    numeric(10, 2) check (distance_km is null or distance_km >= 0),
  notes          text check (notes is null or char_length(notes) <= 1000),
  created_by     uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint route_legs_distinct_stops check (from_stop_id <> to_stop_id),
  constraint route_legs_times_in_order check (departure_at is null or arrival_at is null or arrival_at >= departure_at),
  constraint route_legs_from_stop_fk foreign key (trip_id, from_stop_id) references public.trip_stops (trip_id, id) on delete cascade,
  constraint route_legs_to_stop_fk   foreign key (trip_id, to_stop_id)   references public.trip_stops (trip_id, id) on delete cascade
);
create index route_legs_trip_from_idx on public.route_legs (trip_id, from_stop_id);
create index route_legs_trip_to_idx on public.route_legs (trip_id, to_stop_id);
create index route_legs_created_by_idx on public.route_legs (created_by);

-- 2.6 expenses — amounts in paise.
create table public.expenses (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips (id) on delete cascade,
  paid_by       uuid not null references public.profiles (id) on delete restrict,
  title         text not null check (char_length(btrim(title)) between 1 and 120),
  notes         text check (notes is null or char_length(notes) <= 1000),
  category      public.expense_category not null default 'other',
  amount_paise  bigint not null check (amount_paise > 0 and amount_paise <= 100000000000), -- ≤ ₹100 crore sanity cap
  split_method  public.split_method not null default 'equal',
  spent_on      date not null default current_date,
  stop_id       uuid,
  location_name text check (location_name is null or char_length(location_name) <= 160),
  latitude      numeric(9, 6) check (latitude between -90 and 90),
  longitude     numeric(9, 6) check (longitude between -180 and 180),
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint expenses_coordinates_pair check ((latitude is null) = (longitude is null)),
  constraint expenses_id_trip_id_key unique (id, trip_id),
  -- Stop must belong to the same trip; if the stop is deleted only stop_id is cleared.
  constraint expenses_stop_fk foreign key (trip_id, stop_id) references public.trip_stops (trip_id, id) on delete set null (stop_id)
);
create index expenses_trip_spent_on_idx on public.expenses (trip_id, spent_on desc);
create index expenses_trip_stop_idx on public.expenses (trip_id, stop_id) where stop_id is not null;
create index expenses_paid_by_idx on public.expenses (paid_by);
create index expenses_created_by_idx on public.expenses (created_by);

-- 2.7 expense_shares — each person's fixed portion of an expense, in paise.
create table public.expense_shares (
  id          uuid primary key default gen_random_uuid(),
  expense_id  uuid not null,
  trip_id     uuid not null,
  user_id     uuid not null references public.profiles (id) on delete restrict,
  share_paise bigint not null check (share_paise >= 0),
  share_units numeric(10, 4) check (share_units is null or share_units > 0), -- weight, for split_method = 'shares'
  created_at  timestamptz not null default now(),
  constraint expense_shares_expense_fk foreign key (expense_id, trip_id) references public.expenses (id, trip_id) on delete cascade,
  constraint expense_shares_one_per_user unique (expense_id, user_id)
);
create index expense_shares_trip_user_idx on public.expense_shares (trip_id, user_id);
create index expense_shares_user_idx on public.expense_shares (user_id);

-- 2.8 settlements — recorded repayments between two members.
create table public.settlements (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  from_user_id uuid not null references public.profiles (id) on delete restrict,
  to_user_id   uuid not null references public.profiles (id) on delete restrict,
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000000),
  settled_on   date not null default current_date,
  note         text check (note is null or char_length(note) <= 500),
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint settlements_distinct_users check (from_user_id <> to_user_id)
);
create index settlements_trip_settled_on_idx on public.settlements (trip_id, settled_on desc);
create index settlements_from_user_idx on public.settlements (from_user_id);
create index settlements_to_user_idx on public.settlements (to_user_id);
create index settlements_created_by_idx on public.settlements (created_by);

-- 2.9 activity_logs — append-only audit trail, written only by triggers.
create table public.activity_logs (
  id          bigint generated always as identity primary key,
  trip_id     uuid not null references public.trips (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null check (action ~ '^[a-z_]+\.[a-z_]+$'),
  entity_type text not null check (entity_type in ('trip', 'trip_member', 'expense', 'settlement')),
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index activity_logs_trip_created_idx on public.activity_logs (trip_id, created_at desc);
create index activity_logs_actor_idx on public.activity_logs (actor_id);

-- -----------------------------------------------------------------------------
-- 3. RLS helper functions (SECURITY DEFINER, private schema)
--    They read trip_members as the table owner, which avoids infinite
--    recursion when trip_members' own policies need membership checks.
-- -----------------------------------------------------------------------------

-- Is the CURRENT user an active member of the trip?
create function private.is_trip_member(p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id
      and m.user_id = (select auth.uid())
      and m.left_at is null
  );
$$;

-- Is the CURRENT user an active admin of the trip?
create function private.is_trip_admin(p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id
      and m.user_id = (select auth.uid())
      and m.role = 'admin'
      and m.left_at is null
  );
$$;

-- Is a GIVEN user currently an active member of the trip?
create function private.is_active_member(p_trip_id uuid, p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id and m.user_id = p_user_id and m.left_at is null
  );
$$;

-- Has a GIVEN user ever been a member of the trip (active or former)?
create function private.is_trip_participant(p_trip_id uuid, p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.trip_members m
    where m.trip_id = p_trip_id and m.user_id = p_user_id
  );
$$;

-- May the CURRENT user see this profile? (own profile, or anyone who is/was in
-- a trip the current user actively belongs to — so former members' names still
-- show up next to old expenses.)
create function private.can_view_profile(p_profile_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_profile_id = (select auth.uid())
      or exists (
        select 1
        from public.trip_members mine
        join public.trip_members theirs on theirs.trip_id = mine.trip_id
        where mine.user_id = (select auth.uid())
          and mine.left_at is null
          and theirs.user_id = p_profile_id
      );
$$;

-- May the CURRENT user edit/delete this expense (and its shares)?
-- Active member AND (creator OR payer OR trip admin).
create function private.can_manage_expense(p_expense_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.expenses e
    where e.id = p_expense_id
      and private.is_trip_member(e.trip_id)
      and (
        e.created_by = (select auth.uid())
        or e.paid_by = (select auth.uid())
        or private.is_trip_admin(e.trip_id)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 4. Trigger functions
-- -----------------------------------------------------------------------------

-- 4.1 Keep updated_at fresh.
create function private.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 4.2 Create a profile whenever a new auth user signs up.
--     Uses the display_name sent at sign-up, else the email's local part.
create function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Traveller'
      ),
      80
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 4.3 Make the trip creator its first admin.
create function private.handle_new_trip()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.trip_members (trip_id, user_id, role)
    values (new.id, new.created_by, 'admin');
  end if;
  return null;
end;
$$;

-- 4.4 Normalise new memberships: server-controlled timestamps and inviter.
create function private.prepare_trip_member()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  new.joined_at  := now();
  new.left_at    := null;
  new.created_at := now();
  if v_uid is not null then
    new.invited_by := case when new.user_id = v_uid then null else v_uid end;
  end if;
  return new;
end;
$$;

-- 4.5 Guard membership changes (roles, leaving, last admin).
create function private.guard_trip_member_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if new.trip_id <> old.trip_id or new.user_id <> old.user_id
     or new.joined_at <> old.joined_at or new.created_at <> old.created_at
     or new.invited_by is distinct from old.invited_by then
    raise exception 'Membership identity fields cannot be changed.' using errcode = '42501';
  end if;

  if old.left_at is not null then
    raise exception 'A past membership cannot be changed. Add the person to the trip again instead.'
      using errcode = '42501';
  end if;

  if new.left_at is not null and new.left_at is distinct from old.left_at then
    new.left_at := now(); -- leaving time is always recorded by the server
  end if;

  -- Permission rules for signed-in users (SQL Editor / service role skip these).
  if v_uid is not null then
    if new.role <> old.role and not private.is_trip_admin(old.trip_id) then
      raise exception 'Only trip admins can change member roles.' using errcode = '42501';
    end if;
    if new.left_at is not null and old.user_id <> v_uid and not private.is_trip_admin(old.trip_id) then
      raise exception 'Only trip admins can remove other members.' using errcode = '42501';
    end if;
  end if;

  -- A trip must always keep at least one active admin.
  if old.role = 'admin' and (new.left_at is not null or new.role <> 'admin') then
    if not exists (
      select 1 from public.trip_members m
      where m.trip_id = old.trip_id and m.id <> old.id and m.role = 'admin' and m.left_at is null
    ) then
      raise exception 'A trip needs at least one admin. Make someone else an admin first.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

-- 4.6 The payer of an expense must be an active member of the trip.
create function private.validate_expense()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' or new.paid_by <> old.paid_by)
     and not private.is_active_member(new.trip_id, new.paid_by) then
    raise exception 'The person who paid must be a current member of this trip.' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- 4.7 Everyone sharing an expense must be (or have been) a trip member.
create function private.validate_expense_share()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_trip_participant(new.trip_id, new.user_id) then
    raise exception 'Everyone sharing an expense must be a member of this trip.' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- 4.8 Both sides of a settlement must be (or have been) trip members.
create function private.validate_settlement()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_trip_participant(new.trip_id, new.from_user_id)
     or not private.is_trip_participant(new.trip_id, new.to_user_id) then
    raise exception 'Both people in a settlement must be members of this trip.' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- 4.9 Deferred check (runs at COMMIT): shares must sum to the expense amount.
create function private.check_expense_share_totals()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_expense_id uuid;
  v_amount     bigint;
  v_total      bigint;
begin
  if tg_table_name = 'expenses' then
    v_expense_id := new.id;
  elsif tg_op = 'DELETE' then
    v_expense_id := old.expense_id;
  else
    v_expense_id := new.expense_id;
  end if;

  select e.amount_paise into v_amount from public.expenses e where e.id = v_expense_id;
  if not found then
    return null; -- expense was deleted; its shares went with it
  end if;

  select coalesce(sum(s.share_paise), 0) into v_total
  from public.expense_shares s where s.expense_id = v_expense_id;

  if v_total <> v_amount then
    raise exception 'Expense shares add up to % paise, but the expense is % paise.', v_total, v_amount
      using errcode = '23514';
  end if;
  return null;
end;
$$;

-- 4.10 Activity log writer (skips silently if the trip is being deleted).
create function private.log_activity(
  p_trip_id uuid, p_action text, p_entity_type text, p_entity_id uuid, p_metadata jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.trips t where t.id = p_trip_id) then
    return;
  end if;
  insert into public.activity_logs (trip_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_trip_id, (select auth.uid()), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

create function private.log_trip_activity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.id, 'trip.created', 'trip', new.id, jsonb_build_object('name', new.name));
  else
    perform private.log_activity(new.id, 'trip.updated', 'trip', new.id,
      jsonb_build_object('name', new.name, 'status', new.status));
  end if;
  return null;
end;
$$;

create function private.log_trip_member_activity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.trip_id, 'member.joined', 'trip_member', new.id,
      jsonb_build_object('user_id', new.user_id, 'role', new.role));
    return null;
  end if;

  if old.left_at is null and new.left_at is not null then
    perform private.log_activity(new.trip_id,
      case when new.user_id = (select auth.uid()) then 'member.left' else 'member.removed' end,
      'trip_member', new.id, jsonb_build_object('user_id', new.user_id));
  end if;
  if new.role <> old.role then
    perform private.log_activity(new.trip_id, 'member.role_changed', 'trip_member', new.id,
      jsonb_build_object('user_id', new.user_id, 'from', old.role, 'to', new.role));
  end if;
  return null;
end;
$$;

create function private.log_expense_activity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform private.log_activity(old.trip_id, 'expense.deleted', 'expense', old.id,
      jsonb_build_object('title', old.title, 'amount_paise', old.amount_paise));
  elsif tg_op = 'INSERT' then
    perform private.log_activity(new.trip_id, 'expense.created', 'expense', new.id,
      jsonb_build_object('title', new.title, 'amount_paise', new.amount_paise));
  else
    perform private.log_activity(new.trip_id, 'expense.updated', 'expense', new.id,
      jsonb_build_object('title', new.title, 'amount_paise', new.amount_paise));
  end if;
  return null;
end;
$$;

create function private.log_settlement_activity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform private.log_activity(old.trip_id, 'settlement.deleted', 'settlement', old.id,
      jsonb_build_object('from_user_id', old.from_user_id, 'to_user_id', old.to_user_id, 'amount_paise', old.amount_paise));
  else
    perform private.log_activity(new.trip_id, 'settlement.recorded', 'settlement', new.id,
      jsonb_build_object('from_user_id', new.from_user_id, 'to_user_id', new.to_user_id, 'amount_paise', new.amount_paise));
  end if;
  return null;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------

-- Auth → profile
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- updated_at
create trigger profiles_set_updated_at   before update on public.profiles   for each row execute function private.set_updated_at();
create trigger trips_set_updated_at      before update on public.trips      for each row execute function private.set_updated_at();
create trigger trip_stops_set_updated_at before update on public.trip_stops for each row execute function private.set_updated_at();
create trigger route_legs_set_updated_at before update on public.route_legs for each row execute function private.set_updated_at();
create trigger expenses_set_updated_at   before update on public.expenses   for each row execute function private.set_updated_at();

-- trips (AFTER triggers fire in name order: log first, then owner membership)
create trigger trips_log_activity after insert or update on public.trips
  for each row execute function private.log_trip_activity();
create trigger trips_owner_membership after insert on public.trips
  for each row execute function private.handle_new_trip();

-- trip_members
create trigger trip_members_prepare before insert on public.trip_members
  for each row execute function private.prepare_trip_member();
create trigger trip_members_guard_update before update on public.trip_members
  for each row execute function private.guard_trip_member_update();
create trigger trip_members_log_activity after insert or update on public.trip_members
  for each row execute function private.log_trip_member_activity();

-- expenses & shares
create trigger expenses_validate before insert or update on public.expenses
  for each row execute function private.validate_expense();
create trigger expenses_log_activity after insert or update or delete on public.expenses
  for each row execute function private.log_expense_activity();
create trigger expense_shares_validate before insert or update on public.expense_shares
  for each row execute function private.validate_expense_share();

create constraint trigger expense_shares_total_check
  after insert or update or delete on public.expense_shares
  deferrable initially deferred
  for each row execute function private.check_expense_share_totals();
create constraint trigger expenses_total_check
  after insert or update on public.expenses
  deferrable initially deferred
  for each row execute function private.check_expense_share_totals();

-- settlements
create trigger settlements_validate before insert on public.settlements
  for each row execute function private.validate_settlement();
create trigger settlements_log_activity after insert or delete on public.settlements
  for each row execute function private.log_settlement_activity();

-- -----------------------------------------------------------------------------
-- 6. Privileges
--    Start from nothing, then grant only what the app needs.
--    `anon` (signed-out visitors) gets no table access at all.
-- -----------------------------------------------------------------------------
revoke all on table
  public.profiles, public.trips, public.trip_members, public.trip_stops, public.route_legs,
  public.expenses, public.expense_shares, public.settlements, public.activity_logs
from anon, authenticated;

grant select on table
  public.profiles, public.trips, public.trip_members, public.trip_stops, public.route_legs,
  public.expenses, public.expense_shares, public.settlements, public.activity_logs
to authenticated;

-- profiles: rows are created by the sign-up trigger; users may edit their own name/avatar.
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- trips: created_by is always filled from the session (auth.uid()), never by the client.
grant insert (id, name, description, destination, start_date, end_date, status) on public.trips to authenticated;
grant update (name, description, destination, start_date, end_date, status)     on public.trips to authenticated;
grant delete on public.trips to authenticated;

-- trip_members: no DELETE — leaving/removal sets left_at to preserve history.
grant insert (trip_id, user_id, role) on public.trip_members to authenticated;
grant update (role, left_at)          on public.trip_members to authenticated;

grant insert (id, trip_id, name, sort_order, latitude, longitude, arrival_date, departure_date, notes) on public.trip_stops to authenticated;
grant update (name, sort_order, latitude, longitude, arrival_date, departure_date, notes)               on public.trip_stops to authenticated;
grant delete on public.trip_stops to authenticated;

grant insert (id, trip_id, from_stop_id, to_stop_id, transport_mode, departure_at, arrival_at, distance_km, notes) on public.route_legs to authenticated;
grant update (from_stop_id, to_stop_id, transport_mode, departure_at, arrival_at, distance_km, notes)               on public.route_legs to authenticated;
grant delete on public.route_legs to authenticated;

grant insert (id, trip_id, paid_by, title, notes, category, amount_paise, split_method, spent_on, stop_id, location_name, latitude, longitude) on public.expenses to authenticated;
grant update (paid_by, title, notes, category, amount_paise, split_method, spent_on, stop_id, location_name, latitude, longitude)              on public.expenses to authenticated;
grant delete on public.expenses to authenticated;

grant insert (expense_id, trip_id, user_id, share_paise, share_units) on public.expense_shares to authenticated;
grant update (share_paise, share_units)                               on public.expense_shares to authenticated;
grant delete on public.expense_shares to authenticated;

-- settlements are immutable once recorded (delete and re-record to correct).
grant insert (id, trip_id, from_user_id, to_user_id, amount_paise, settled_on, note) on public.settlements to authenticated;
grant delete on public.settlements to authenticated;

-- activity_logs: read-only for users; only triggers write to it.

-- Functions: only the RLS helpers are executable by signed-in users.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function
  private.is_trip_member(uuid),
  private.is_trip_admin(uuid),
  private.can_view_profile(uuid),
  private.can_manage_expense(uuid)
to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.trips          enable row level security;
alter table public.trip_members   enable row level security;
alter table public.trip_stops     enable row level security;
alter table public.route_legs     enable row level security;
alter table public.expenses       enable row level security;
alter table public.expense_shares enable row level security;
alter table public.settlements    enable row level security;
alter table public.activity_logs  enable row level security;

-- profiles
create policy "Profiles: visible to self and trip-mates"
  on public.profiles for select to authenticated
  using (private.can_view_profile(id));

create policy "Profiles: users update only their own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- trips
-- NOTE: a brand-new trip only becomes visible once the creator's membership
-- exists (added by trigger after the insert). Insert trips WITHOUT asking for
-- the row back (no .select()), then fetch it — or use a database function.
create policy "Trips: members can view"
  on public.trips for select to authenticated
  using (private.is_trip_member(id));

create policy "Trips: users create trips as themselves"
  on public.trips for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "Trips: admins can update"
  on public.trips for update to authenticated
  using (private.is_trip_admin(id))
  with check (private.is_trip_admin(id));

create policy "Trips: admins can delete"
  on public.trips for delete to authenticated
  using (private.is_trip_admin(id));

-- trip_members
create policy "Members: visible to members of the same trip"
  on public.trip_members for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Members: admins add members"
  on public.trip_members for insert to authenticated
  with check (private.is_trip_admin(trip_id));

-- Admins manage anyone; a member may update only their own active row (to leave).
-- Role changes by non-admins are blocked by the guard trigger.
create policy "Members: admins manage, members can leave"
  on public.trip_members for update to authenticated
  using (private.is_trip_admin(trip_id) or (user_id = (select auth.uid()) and left_at is null))
  with check (private.is_trip_admin(trip_id) or user_id = (select auth.uid()));

-- trip_stops
create policy "Stops: members can view"
  on public.trip_stops for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Stops: members can add"
  on public.trip_stops for insert to authenticated
  with check (private.is_trip_member(trip_id) and created_by = (select auth.uid()));

create policy "Stops: creator or admin can update"
  on public.trip_stops for update to authenticated
  using (private.is_trip_member(trip_id) and (created_by = (select auth.uid()) or private.is_trip_admin(trip_id)))
  with check (private.is_trip_member(trip_id));

create policy "Stops: creator or admin can delete"
  on public.trip_stops for delete to authenticated
  using (private.is_trip_member(trip_id) and (created_by = (select auth.uid()) or private.is_trip_admin(trip_id)));

-- route_legs
create policy "Legs: members can view"
  on public.route_legs for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Legs: members can add"
  on public.route_legs for insert to authenticated
  with check (private.is_trip_member(trip_id) and created_by = (select auth.uid()));

create policy "Legs: creator or admin can update"
  on public.route_legs for update to authenticated
  using (private.is_trip_member(trip_id) and (created_by = (select auth.uid()) or private.is_trip_admin(trip_id)))
  with check (private.is_trip_member(trip_id));

create policy "Legs: creator or admin can delete"
  on public.route_legs for delete to authenticated
  using (private.is_trip_member(trip_id) and (created_by = (select auth.uid()) or private.is_trip_admin(trip_id)));

-- expenses
create policy "Expenses: members can view"
  on public.expenses for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Expenses: members can add as themselves"
  on public.expenses for insert to authenticated
  with check (private.is_trip_member(trip_id) and created_by = (select auth.uid()));

create policy "Expenses: creator, payer or admin can update"
  on public.expenses for update to authenticated
  using (private.can_manage_expense(id))
  with check (private.is_trip_member(trip_id));

create policy "Expenses: creator, payer or admin can delete"
  on public.expenses for delete to authenticated
  using (private.can_manage_expense(id));

-- expense_shares
create policy "Shares: members can view"
  on public.expense_shares for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Shares: expense managers can add"
  on public.expense_shares for insert to authenticated
  with check (private.can_manage_expense(expense_id));

create policy "Shares: expense managers can update"
  on public.expense_shares for update to authenticated
  using (private.can_manage_expense(expense_id))
  with check (private.can_manage_expense(expense_id));

create policy "Shares: expense managers can delete"
  on public.expense_shares for delete to authenticated
  using (private.can_manage_expense(expense_id));

-- settlements: you can only record payments you are part of (admins may record any).
create policy "Settlements: members can view"
  on public.settlements for select to authenticated
  using (private.is_trip_member(trip_id));

create policy "Settlements: record payments you are part of"
  on public.settlements for insert to authenticated
  with check (
    private.is_trip_member(trip_id)
    and created_by = (select auth.uid())
    and (
      from_user_id = (select auth.uid())
      or to_user_id = (select auth.uid())
      or private.is_trip_admin(trip_id)
    )
  );

create policy "Settlements: recorder or admin can delete"
  on public.settlements for delete to authenticated
  using (private.is_trip_member(trip_id) and (created_by = (select auth.uid()) or private.is_trip_admin(trip_id)));

-- activity_logs
create policy "Activity: members can view"
  on public.activity_logs for select to authenticated
  using (private.is_trip_member(trip_id));

-- -----------------------------------------------------------------------------
-- 8. Backfill profiles for any users who signed up before this migration
-- -----------------------------------------------------------------------------
insert into public.profiles (id, display_name)
select
  u.id,
  left(
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Traveller'
    ),
    80
  )
from auth.users u
on conflict (id) do nothing;

commit;
