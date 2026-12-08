import { sumPaise } from '@/lib/money'
import { getSupabase } from '@/lib/supabase'
import type { Trip } from '@/types/database'
import { TripNotVisibleError } from '../lib/tripErrors'
import type { CreateTripValues } from '../lib/tripSchema'
import type { TripDetails, TripMemberView, TripSummary } from '../types'

/**
 * Trips data access. Every query runs as the signed-in user, so Row Level
 * Security decides what comes back: only trips the user actively belongs to.
 */

const TRIP_COLUMNS =
  'id, name, description, origin, destination, start_date, end_date, status, base_currency, created_by, created_at, updated_at'

const STOP_COLUMNS =
  'id, trip_id, name, sort_order, latitude, longitude, arrival_date, departure_date, notes, created_by, created_at, updated_at'

/** How many recent activity entries the trip page shows. */
const ACTIVITY_LIMIT = 15

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Creates a trip for the signed-in user and returns it as saved.
 *
 * - The id is generated here, so the trip can be fetched right after inserting.
 * - created_by is NOT sent: the database fills it from auth.uid(), and RLS
 *   rejects any other value.
 * - No .select() on the insert: a trip is only readable by its members, and the
 *   creator's admin membership is added by a database trigger AFTER the insert.
 */
export async function createTrip(values: CreateTripValues): Promise<Trip> {
  const id = crypto.randomUUID()
  const { error } = await getSupabase().from('trips').insert({
    id,
    name: values.name,
    origin: values.origin,
    destination: values.destination,
    start_date: values.startDate,
    end_date: values.endDate,
    base_currency: values.baseCurrency,
  })
  if (error) throw error

  const trip = await fetchTrip(id)
  if (!trip) throw new TripNotVisibleError()
  return trip
}

/** One trip, or null if it doesn't exist or the user isn't a member (RLS hides it). */
export async function fetchTrip(tripId: string): Promise<Trip | null> {
  if (!UUID_PATTERN.test(tripId)) return null
  const { data, error } = await getSupabase().from('trips').select(TRIP_COLUMNS).eq('id', tripId).maybeSingle()
  if (error) throw error
  return data
}

/** All trips the signed-in user belongs to, soonest first, with active member counts. */
export async function listMyTrips(): Promise<TripSummary[]> {
  const { data: trips, error } = await getSupabase()
    .from('trips')
    .select(TRIP_COLUMNS)
    .order('start_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  if (trips.length === 0) return []

  const counts = await countActiveMembers(trips.map((trip) => trip.id))
  return trips.map((trip) => ({ ...trip, memberCount: counts.get(trip.id) ?? 0 }))
}

async function countActiveMembers(tripIds: string[]): Promise<Map<string, number>> {
  const { data, error } = await getSupabase()
    .from('trip_members')
    .select('trip_id')
    .in('trip_id', tripIds)
    .is('left_at', null)
  if (error) throw error

  const counts = new Map<string, number>()
  for (const row of data) counts.set(row.trip_id, (counts.get(row.trip_id) ?? 0) + 1)
  return counts
}

/** Everything the trip page shows. Null if the trip doesn't exist or isn't visible to this user. */
export async function fetchTripDetails(tripId: string): Promise<TripDetails | null> {
  const trip = await fetchTrip(tripId)
  if (!trip) return null

  const supabase = getSupabase()
  const [membersResult, stopsResult, expensesResult, activityResult] = await Promise.all([
    supabase
      .from('trip_members')
      // All memberships, including people who left, so the page can show them as inactive.
      .select('id, user_id, role, joined_at, left_at')
      .eq('trip_id', tripId)
      .order('joined_at', { ascending: true }),
    supabase.from('trip_stops').select(STOP_COLUMNS).eq('trip_id', tripId).order('sort_order', { ascending: true }),
    supabase.from('expenses').select('amount_paise').eq('trip_id', tripId),
    supabase
      .from('activity_logs')
      .select('id, actor_id, action, metadata, created_at')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(ACTIVITY_LIMIT),
  ])
  if (membersResult.error) throw membersResult.error
  if (stopsResult.error) throw stopsResult.error
  if (expensesResult.error) throw expensesResult.error
  if (activityResult.error) throw activityResult.error

  const memberships = membersResult.data
  const activity = activityResult.data
  // Profiles of current members plus anyone named in the activity (RLS also allows former trip-mates).
  const peopleIds = new Set(memberships.map((member) => member.user_id))
  for (const row of activity) {
    if (row.actor_id) peopleIds.add(row.actor_id)
    const meta = row.metadata
    if (meta && typeof meta === 'object' && !Array.isArray(meta) && typeof meta.user_id === 'string') {
      peopleIds.add(meta.user_id)
    }
  }
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', [...peopleIds])
  if (profilesError) throw profilesError

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]))
  const members: TripMemberView[] = memberships
    .map((member) => {
      const profile = profileById.get(member.user_id)
      return {
        membershipId: member.id,
        userId: member.user_id,
        displayName: profile?.display_name ?? 'Traveller',
        avatarUrl: profile?.avatar_url ?? null,
        role: member.role,
        joinedAt: member.joined_at,
        leftAt: member.left_at,
      }
    })
    // Admins first, then in the order people joined.
    .sort((a, b) => Number(b.role === 'admin') - Number(a.role === 'admin'))

  const amounts = expensesResult.data.map((expense) => expense.amount_paise)
  return {
    trip,
    members,
    stops: stopsResult.data,
    expenses: { count: amounts.length, totalPaise: sumPaise(amounts) },
    activity,
    names: Object.fromEntries(profiles.map((profile) => [profile.id, profile.display_name])),
  }
}

/** Match the version the admin reviewed so a stale form cannot overwrite a newer edit. */
export async function updateTrip(trip: Trip, values: CreateTripValues) {
  const { data, error } = await getSupabase().from('trips')
    .update({ name: values.name, origin: values.origin, destination: values.destination,
      start_date: values.startDate, end_date: values.endDate })
    .eq('id', trip.id).eq('updated_at', trip.updated_at).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('The trip changed or you no longer have access. Reopen the trip and try again.')
}

export async function deleteTrip(trip: Trip) {
  const { data, error } = await getSupabase().from('trips').delete()
    .eq('id', trip.id).eq('updated_at', trip.updated_at).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('The trip changed or you no longer have access. Reopen the trip and try again.')
}
