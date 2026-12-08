-- =============================================================================
-- TripSplit — Migration 002: trip origin city and base currency
-- =============================================================================
--
-- HOW TO APPLY (manually, once, AFTER migration 001):
--   Supabase Dashboard → SQL Editor → New query → paste this whole file → Run.
--   It runs in one transaction: if anything fails, nothing changes.
--
-- WHAT IT DOES
--   * trips.origin: the city the group sets off from (optional for older
--     trips; the app requires it for new ones).
--   * trips.base_currency: the trip's currency. Every money column stores
--     integer paise, so INR is the only allowed value for now. Supporting more
--     currencies later means a new migration that also handles minor units.
--   * Column grants: users may set origin and base_currency when creating a
--     trip, and edit origin later. base_currency is NOT updatable, so a trip's
--     currency can never change underneath its recorded expenses.
--
-- SAFE TO RUN ON A LIVE DATABASE
--   * Only adds columns. Existing trips get origin = NULL, base_currency = 'INR'.
--   * RLS, policies, triggers (including the creator's admin membership) and
--     migration 001 are unchanged.
-- =============================================================================

begin;

alter table public.trips
  add column origin text
    constraint trips_origin_length check (origin is null or char_length(btrim(origin)) between 1 and 120),
  add column base_currency text not null default 'INR'
    constraint trips_base_currency_supported check (base_currency = 'INR');

comment on column public.trips.origin is 'City the trip starts from.';
comment on column public.trips.base_currency is 'ISO 4217 code. Money is stored in paise, so only INR is allowed for now.';

grant insert (origin, base_currency) on public.trips to authenticated;
grant update (origin)                on public.trips to authenticated;

commit;
