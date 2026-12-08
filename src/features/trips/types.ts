import type { Trip, TripRole, TripStop } from '@/types/database'
import type { ActivityRow } from './lib/tripActivity'

/** A trip as shown in lists: the database row plus its number of active members. */
export type TripSummary = Trip & { memberCount: number }

/** An active member of a trip, joined with their public profile. */
export type TripMemberView = {
  membershipId: string
  userId: string
  displayName: string
  avatarUrl: string | null
  role: TripRole
  joinedAt: string
  /** Set when the person left or was removed (membership rows are never deleted). */
  leftAt: string | null
}

/** Totals computed from the trip's real expense rows (integer paise). */
export type TripExpenseSummary = {
  count: number
  totalPaise: number
}

export type TripDetails = {
  trip: Trip
  members: TripMemberView[]
  /** Columns from migration 001 only, so the trip page works before migration 004 is applied. */
  stops: Omit<TripStop, 'arrival_time' | 'departure_time' | 'address'>[]
  expenses: TripExpenseSummary
  /** Most recent activity first (written by database triggers). */
  activity: ActivityRow[]
  /** Display names of everyone who appears in the trip (members and activity actors), by user id. */
  names: Record<string, string>
}
