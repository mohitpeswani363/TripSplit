import { getSupabase } from '@/lib/supabase'
import type { RouteLeg, TripStop } from '@/types/database'
import { toPayload, type RouteStopDraft } from '../lib/routePlan'

/**
 * Route planner data. Reads use the normal tables (RLS: trip members only).
 * Writes go ONLY through save_trip_route(), which saves every stop and leg in one
 * transaction and refuses to overwrite a newer version (migration 004).
 */

const STOP_COLUMNS =
  'id, trip_id, name, sort_order, latitude, longitude, arrival_date, departure_date, arrival_time, departure_time, address, notes, created_by, created_at, updated_at'
const LEG_COLUMNS =
  'id, trip_id, from_stop_id, to_stop_id, transport_mode, departure_at, arrival_at, distance_km, notes, created_by, created_at, updated_at'

export type SavedRoute = {
  stops: TripStop[]
  legs: RouteLeg[]
  /** 0 for a trip whose route was never saved. */
  revision: number
  updatedAt: string | null
  updatedBy: string | null
}

export async function fetchRoute(tripId: string): Promise<SavedRoute> {
  const supabase = getSupabase()
  const [stops, legs, meta] = await Promise.all([
    supabase.from('trip_stops').select(STOP_COLUMNS).eq('trip_id', tripId).order('sort_order', { ascending: true }),
    supabase.from('route_legs').select(LEG_COLUMNS).eq('trip_id', tripId),
    supabase.from('trip_routes').select('revision, updated_at, updated_by').eq('trip_id', tripId).maybeSingle(),
  ])
  if (stops.error) throw stops.error
  if (legs.error) throw legs.error
  if (meta.error) throw meta.error
  return {
    stops: stops.data,
    legs: legs.data,
    revision: meta.data?.revision ?? 0,
    updatedAt: meta.data?.updated_at ?? null,
    updatedBy: meta.data?.updated_by ?? null,
  }
}

/** Saves the whole route atomically on top of `expectedRevision`, then returns what the database now holds. */
export async function saveRoute(tripId: string, expectedRevision: number, route: RouteStopDraft[]): Promise<SavedRoute> {
  const { error } = await getSupabase().rpc('save_trip_route', {
    p_trip_id: tripId,
    p_expected_revision: expectedRevision,
    p_stops: toPayload(route),
  })
  if (error) throw error
  return fetchRoute(tripId)
}

/** True for "someone else saved first" (the editor should reload). */
export function isRouteConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'TS409'
}

/**
 * Calls `onChange` when anyone saves this trip's route (Supabase Realtime; RLS decides
 * who receives it). Returns an unsubscribe function. The planner also refreshes on
 * window focus, so it still syncs if Realtime is unavailable.
 */
export function subscribeToRouteChanges(tripId: string, onChange: (revision: number | null) => void): () => void {
  const supabase = getSupabase()
  const channel = supabase
    .channel(`trip-route:${tripId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'trip_routes', filter: `trip_id=eq.${tripId}` },
      (payload) => {
        const row = payload.new as { revision?: unknown } | null
        onChange(typeof row?.revision === 'number' ? row.revision : null)
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
