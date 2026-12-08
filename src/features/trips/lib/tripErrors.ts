import { SupabaseConfigError } from '@/lib/supabase'

const NETWORK_MESSAGE = 'We couldn’t reach the server. Check your internet connection and try again.'
const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

/** Thrown when a trip was saved but can't be read back (e.g. the membership trigger is missing). */
export class TripNotVisibleError extends Error {
  constructor() {
    super('The trip was saved, but it could not be loaded. Refresh the page to see it in your trips.')
    this.name = 'TripNotVisibleError'
  }
}

function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
}

function errorText(error: unknown): string {
  return typeof error === 'object' && error !== null && 'message' in error ? String(error.message) : ''
}

/**
 * Messages raised on purpose by our database functions and triggers (e.g. "A trip
 * needs at least one admin…") are written for people, so they are shown as-is.
 * Postgres' own technical messages are not.
 */
const TECHNICAL_MESSAGE = /permission denied|violates|duplicate key|syntax|column|relation|function/i

/** Turns any error from the trips API into a sentence that is safe to show users. */
export function toTripErrorMessage(error: unknown): string {
  if (error instanceof SupabaseConfigError || error instanceof TripNotVisibleError) return error.message
  if (error instanceof Error && error.name === 'MembershipNotChangedError') return error.message
  if (error instanceof TypeError) return NETWORK_MESSAGE // fetch() failed

  const code = errorCode(error)
  const message = errorText(error)
  // TS409: the route was saved by someone else first (migration 004). 22023: route input rejected.
  if (['42501', '23514', '22023', 'P0001', 'P0002', 'TS409'].includes(code) && message && !TECHNICAL_MESSAGE.test(message)) {
    return message
  }
  // PGRST202: a database function is missing, so a migration hasn't been applied yet.
  if (code === 'PGRST202') {
    if (message.includes('get_trip_ledger') || message.includes('record_trip_expense')) {
      return 'The ledger is awaiting the TripSplit expenses database migration.'
    }
    return message.includes('save_trip_route')
      ? 'Route saving isn’t set up in the database yet. Apply the migration 20261210000000_route_planner.sql in the Supabase SQL Editor.'
      : 'Invitations aren’t set up in the database yet. Apply the migration 20261209000000_trip_invitations.sql in the Supabase SQL Editor.'
  }

  switch (code) {
    // A column is missing: migration 002 (trip origin and currency) hasn't been applied.
    case 'PGRST204':
    case '42703':
      return 'The database is missing the new trip fields. Apply the migration 20261208000000_trip_origin_and_currency.sql in the Supabase SQL Editor.'
    // A table is missing: migration 001 hasn't been applied.
    case 'PGRST205':
    case '42P01':
      if (message.includes('trip_routes')) {
        return 'The route planner isn’t set up in the database yet. Apply the migration 20261210000000_route_planner.sql in the Supabase SQL Editor.'
      }
      return 'The TripSplit database tables don’t exist yet. Apply the SQL migrations in the Supabase SQL Editor.'
    case '42501':
      return 'You don’t have permission to do that. Only members of a trip can see it, and only admins can change it.'
    case '23514':
      return 'The database rejected these trip details. Check the dates and try again.'
    case 'PGRST301':
    case 'PGRST303':
      return 'Your session has expired. Please log in again.'
    default:
      return GENERIC_MESSAGE
  }
}
