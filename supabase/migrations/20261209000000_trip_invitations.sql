-- =============================================================================
-- TripSplit — Migration 003: trip invitations (link / code) and secure joining
-- =============================================================================
--
-- HOW TO APPLY (manually, once, AFTER migrations 001 and 002):
--   Supabase Dashboard → SQL Editor → New query → paste this whole file → Run.
--   It runs in one transaction: if anything fails, nothing changes.
--
-- WHAT IT ADDS (purely additive: no existing table, policy or row is changed)
--   * public.trip_invites: one invitation code per trip. Only that trip's
--     active admins can read it (RLS). Nobody can write it directly; codes are
--     created and reset only through create_trip_invite().
--   * public.create_trip_invite(trip_id, reset): admins get the trip's code,
--     creating it if needed. reset = true replaces it, so old links stop working.
--   * public.get_trip_invite(code): a limited preview (name, route, dates,
--     member count) for a signed-in person holding a VALID code.
--   * public.join_trip_with_code(code): adds the signed-in user (auth.uid(),
--     never a user id from the browser) as a 'member'. Joining twice is
--     harmless: an existing active membership is returned, never duplicated.
--     joined_at / invited_by are set by the existing prepare_trip_member trigger,
--     and the existing activity-log trigger records "member.joined".
--
-- SECURITY NOTES
--   * Functions are SECURITY DEFINER with an empty search_path, and do their
--     own checks (signed in, valid code, admin). Only `authenticated` may call
--     them; `anon` and PUBLIC may not.
--   * Codes are 10 characters from a 32-letter alphabet (~50 bits of
--     randomness from gen_random_uuid()), so they can't be guessed.
--   * Leaving, removing members and changing roles keep using the existing
--     policies and the guard trigger (at least one admin; history kept).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Table
-- -----------------------------------------------------------------------------
create table public.trip_invites (
  trip_id    uuid primary key references public.trips (id) on delete cascade,
  code       text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index trip_invites_created_by_idx on public.trip_invites (created_by);
comment on table public.trip_invites is 'One shareable invitation code per trip. Readable by trip admins only; written via create_trip_invite().';

alter table public.trip_invites enable row level security;

revoke all on table public.trip_invites from anon, authenticated;
grant select on table public.trip_invites to authenticated;

create policy "Invites: admins can view"
  on public.trip_invites for select to authenticated
  using (private.is_trip_admin(trip_id));

-- -----------------------------------------------------------------------------
-- 2. Helpers (private schema: not callable from the web)
-- -----------------------------------------------------------------------------

-- 10 random characters without look-alikes (no I, O, 0, 1).
-- Randomness comes from gen_random_uuid(); only its fully random bytes are used
-- (bytes 6 and 8 carry fixed UUID version/variant bits). 256 % 32 = 0, so no bias.
create function private.new_invite_code()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_position int;
  v_code text := '';
begin
  foreach v_position in array array[0, 1, 2, 3, 4, 5, 7, 9, 10, 11] loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_position) % 32) + 1, 1);
  end loop;
  return v_code;
end;
$$;

-- Accepts "abcd-efgh 23", "ABCDEFGH23", etc.
create function private.normalize_invite_code(p_code text)
returns text
language sql immutable set search_path = ''
as $$
  select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

revoke all on function private.new_invite_code(), private.normalize_invite_code(text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. API functions (callable by signed-in users via supabase.rpc)
-- -----------------------------------------------------------------------------

-- Admins: get the trip's invitation code (create it on first use, or replace it when p_reset).
create function public.create_trip_invite(p_trip_id uuid, p_reset boolean default false)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
begin
  if v_uid is null then
    raise exception 'Sign in to manage invitations.' using errcode = '42501';
  end if;
  if not private.is_trip_admin(p_trip_id) then
    raise exception 'Only trip admins can manage invitations.' using errcode = '42501';
  end if;

  if not p_reset then
    select i.code into v_code from public.trip_invites i where i.trip_id = p_trip_id;
    if v_code is not null then
      return v_code;
    end if;
  end if;

  -- Retry on the (astronomically unlikely) event of a code collision with another trip.
  for attempt in 1..5 loop
    begin
      v_code := private.new_invite_code();
      if p_reset then
        insert into public.trip_invites (trip_id, code, created_by)
        values (p_trip_id, v_code, v_uid)
        on conflict (trip_id) do update
          set code = excluded.code, created_by = excluded.created_by, created_at = now();
      else
        -- Two admins clicking at once both get the same, first-saved code.
        insert into public.trip_invites (trip_id, code, created_by)
        values (p_trip_id, v_code, v_uid)
        on conflict (trip_id) do nothing;
        select i.code into v_code from public.trip_invites i where i.trip_id = p_trip_id;
      end if;
      return v_code;
    exception when unique_violation then
      -- code already used by another trip: try a new one
    end;
  end loop;
  raise exception 'Could not create an invitation code. Please try again.' using errcode = 'P0001';
end;
$$;

-- Signed-in invitees: limited preview of the trip behind a valid code (no rows for invalid codes).
create function public.get_trip_invite(p_code text)
returns table (
  trip_id      uuid,
  name         text,
  origin       text,
  destination  text,
  start_date   date,
  end_date     date,
  member_count integer,
  is_member    boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    t.id,
    t.name,
    t.origin,
    t.destination,
    t.start_date,
    t.end_date,
    (select count(*)::integer from public.trip_members m where m.trip_id = t.id and m.left_at is null),
    private.is_trip_member(t.id)
  from public.trip_invites i
  join public.trips t on t.id = i.trip_id
  where (select auth.uid()) is not null
    and t.status <> 'archived'
    and i.code = private.normalize_invite_code(p_code);
$$;

-- Signed-in invitees: join the trip as a member. Returns the trip id.
create function public.join_trip_with_code(p_code text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_trip_id uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to join a trip.' using errcode = '42501';
  end if;

  select i.trip_id into v_trip_id
  from public.trip_invites i
  join public.trips t on t.id = i.trip_id
  where i.code = private.normalize_invite_code(p_code)
    and t.status <> 'archived';

  if v_trip_id is null then
    raise exception 'This invitation is invalid or has been reset. Ask the trip admin for a new link.'
      using errcode = 'P0002';
  end if;

  -- Already an active member: nothing to do (no duplicate membership).
  if private.is_trip_member(v_trip_id) then
    return v_trip_id;
  end if;

  begin
    -- The user id ALWAYS comes from auth.uid(). Triggers set joined_at,
    -- invited_by and log the activity.
    insert into public.trip_members (trip_id, user_id, role)
    values (v_trip_id, v_uid, 'member');
  exception when unique_violation then
    -- Joined at the same moment from another tab: the one active membership already exists.
    null;
  end;

  return v_trip_id;
end;
$$;

revoke all on function
  public.create_trip_invite(uuid, boolean),
  public.get_trip_invite(text),
  public.join_trip_with_code(text)
from public, anon;

grant execute on function
  public.create_trip_invite(uuid, boolean),
  public.get_trip_invite(text),
  public.join_trip_with_code(text)
to authenticated;

commit;
