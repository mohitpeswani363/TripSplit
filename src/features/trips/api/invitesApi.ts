import { getSupabase } from '@/lib/supabase'
import type { TripRole } from '@/types/database'

/**
 * Invitations and membership changes.
 * - Codes are created and checked only inside database functions (migration 003),
 *   which take the user from auth.uid(). The browser never sends a user id.
 * - Leaving, removing and role changes are plain updates, allowed by the existing
 *   RLS policies and checked by the guard trigger (e.g. a trip keeps one admin).
 *   Memberships are never deleted, so expense history keeps its people.
 */

export type InvitePreview = {
  tripId: string
  name: string
  origin: string | null
  destination: string | null
  startDate: string | null
  endDate: string | null
  memberCount: number
  isMember: boolean
}

/** Admins: the trip's invitation code (created on first use). reset = true makes old links stop working. */
export async function getTripInviteCode(tripId: string, reset = false): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_trip_invite', { p_trip_id: tripId, p_reset: reset })
  if (error) throw error
  return data
}

/** Preview of the trip behind a code, or null if the code isn't valid. */
export async function previewInvite(code: string): Promise<InvitePreview | null> {
  const { data, error } = await getSupabase().rpc('get_trip_invite', { p_code: code })
  if (error) throw error
  const row = data[0]
  if (!row) return null
  return {
    tripId: row.trip_id,
    name: row.name,
    origin: row.origin,
    destination: row.destination,
    startDate: row.start_date,
    endDate: row.end_date,
    memberCount: row.member_count,
    isMember: row.is_member,
  }
}

/** Joins the signed-in user to the trip as a member. Safe to call twice. Returns the trip id. */
export async function joinTripWithCode(code: string): Promise<string> {
  const { data, error } = await getSupabase().rpc('join_trip_with_code', { p_code: code })
  if (error) throw error
  return data
}

/**
 * The signed-in user leaves the trip. The server records the time.
 * No .select() afterwards: once you've left, RLS no longer lets you read the row.
 */
export async function leaveTrip(membershipId: string): Promise<void> {
  const { error } = await getSupabase()
    .from('trip_members')
    .update({ left_at: new Date().toISOString() })
    .eq('id', membershipId)
    .is('left_at', null)
  if (error) throw error
}

/** Admins: remove someone from the trip (their history stays). */
export async function removeMember(membershipId: string): Promise<void> {
  await updateActiveMembership(membershipId, { left_at: new Date().toISOString() })
}

/** Admins: make someone an admin or a regular member. */
export async function setMemberRole(membershipId: string, role: TripRole): Promise<void> {
  await updateActiveMembership(membershipId, { role })
}

export class MembershipNotChangedError extends Error {
  constructor() {
    super('Nothing was changed. You may not have permission, or this member has already left.')
    this.name = 'MembershipNotChangedError'
  }
}

async function updateActiveMembership(
  membershipId: string,
  changes: { role?: TripRole; left_at?: string },
): Promise<void> {
  // The admin stays a member, so they can read the row back: an empty result means RLS refused it.
  const { data, error } = await getSupabase()
    .from('trip_members')
    .update(changes)
    .eq('id', membershipId)
    .is('left_at', null)
    .select('id')
  if (error) throw error
  if (data.length === 0) throw new MembershipNotChangedError()
}
