import { z } from 'zod'
import type { RouteLeg, TransportMode, TripStop } from '@/types/database'
import { daysBetween } from './tripDates'
import { isIsoDate } from './tripSchema'

/**
 * The route being edited in the planner. It lives in the browser until the user
 * presses Save, then the whole list goes to save_trip_route() in one transaction.
 *
 * Each stop carries the travel mode of the leg to the NEXT stop, so changing one
 * leg's mode only ever changes that one value. When stops are inserted, removed or
 * reordered, a leg keeps its mode only if the same two stops are still next to each
 * other; new legs get a default (see reconcileLegModes).
 */
export type RouteStopDraft = {
  /** Stable key for React and the map (the database id, or a temporary one for new stops). */
  key: string
  /** Database id, or null for a stop that hasn't been saved yet. */
  id: string | null
  name: string
  /** Full address or city line (optional). */
  address: string
  latitude: number | null
  longitude: number | null
  /** YYYY-MM-DD, or '' when not planned. */
  arrivalDate: string
  departureDate: string
  /** HH:MM local time, or ''. A time needs its date. */
  arrivalTime: string
  departureTime: string
  notes: string
  /** Travel mode from this stop to the next one (ignored on the last stop). */
  modeToNext: TransportMode
}

export const MIN_STOPS = 2
export const MAX_STOPS = 50
export const DEFAULT_MODE: TransportMode = 'car'
export const STOP_NAME_MAX = 120
export const STOP_ADDRESS_MAX = 300
export const STOP_NOTES_MAX = 1000

function newKey(): string {
  return `new-${crypto.randomUUID()}`
}

export function emptyStop(patch: Partial<RouteStopDraft> = {}): RouteStopDraft {
  return {
    key: newKey(),
    id: null,
    name: '',
    address: '',
    latitude: null,
    longitude: null,
    arrivalDate: '',
    departureDate: '',
    arrivalTime: '',
    departureTime: '',
    notes: '',
    modeToNext: DEFAULT_MODE,
    ...patch,
  }
}

/** Rebuilds the editable route from saved rows (ordered by sort_order; each leg's mode goes on its start stop). */
export function draftFromDatabase(stops: TripStop[], legs: RouteLeg[]): RouteStopDraft[] {
  const modeFrom = new Map(legs.map((leg) => [leg.from_stop_id, leg.transport_mode]))
  return [...stops]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((stop) => ({
      key: stop.id,
      id: stop.id,
      name: stop.name,
      address: stop.address ?? '',
      latitude: stop.latitude === null ? null : Number(stop.latitude),
      longitude: stop.longitude === null ? null : Number(stop.longitude),
      arrivalDate: stop.arrival_date ?? '',
      departureDate: stop.departure_date ?? '',
      arrivalTime: stop.arrival_time?.slice(0, 5) ?? '',
      departureTime: stop.departure_time?.slice(0, 5) ?? '',
      notes: stop.notes ?? '',
      modeToNext: modeFrom.get(stop.id) ?? DEFAULT_MODE,
    }))
}

/**
 * A starting route of two stops (a start and an end), named from the trip's origin
 * and destination where those are set. Always MIN_STOPS long, so it's valid to save.
 */
export function seedFromTrip(origin: string | null, destination: string | null): RouteStopDraft[] {
  return [origin, destination].map((name) => emptyStop({ name: name?.trim() ?? '' }))
}

// ---------------------------------------------------------------- edits (pure)

const pairKey = (from: string, to: string) => `${from}>${to}`

/**
 * After the order changed, gives every leg of `next` its travel mode:
 *  - a leg whose two stops were already next to each other in `prev` keeps its mode;
 *  - a new leg uses `newLegModes` (keyed "fromKey>toKey") when given, otherwise Car.
 * The last stop has no outgoing leg, so its mode is reset to the default.
 */
export function reconcileLegModes(
  prev: RouteStopDraft[],
  next: RouteStopDraft[],
  newLegModes: Map<string, TransportMode> = new Map(),
): RouteStopDraft[] {
  const kept = new Map<string, TransportMode>()
  prev.forEach((stop, i) => {
    if (i < prev.length - 1) kept.set(pairKey(stop.key, prev[i + 1].key), stop.modeToNext)
  })
  return next.map((stop, i) => {
    const after = next[i + 1]
    const mode = after
      ? (kept.get(pairKey(stop.key, after.key)) ?? newLegModes.get(pairKey(stop.key, after.key)) ?? DEFAULT_MODE)
      : DEFAULT_MODE
    return mode === stop.modeToNext ? stop : { ...stop, modeToNext: mode }
  })
}

/**
 * Inserts a new stop at `index`. If it splits a leg, both new legs start with that
 * leg's mode (inserting into a train leg gives train → new stop → train).
 */
export function insertStop(route: RouteStopDraft[], index: number, patch: Partial<RouteStopDraft> = {}) {
  const at = Math.max(0, Math.min(index, route.length))
  const stop = emptyStop(patch)
  const next = [...route.slice(0, at), stop, ...route.slice(at)]
  const hints = new Map<string, TransportMode>()
  const before = route[at - 1]
  const after = route[at]
  if (before && after) {
    hints.set(pairKey(before.key, stop.key), before.modeToNext)
    hints.set(pairKey(stop.key, after.key), before.modeToNext)
  }
  return { route: reconcileLegModes(route, next, hints), key: stop.key }
}

/** Removes a stop. The new leg that bridges the gap takes the mode of the leg that left the stop before it. */
export function removeStop(route: RouteStopDraft[], key: string): RouteStopDraft[] {
  const index = route.findIndex((stop) => stop.key === key)
  if (index === -1) return route
  const next = route.filter((stop) => stop.key !== key)
  const hints = new Map<string, TransportMode>()
  const before = route[index - 1]
  const after = route[index + 1]
  if (before && after) hints.set(pairKey(before.key, after.key), before.modeToNext)
  return reconcileLegModes(route, next, hints)
}

/** Moves the stop at `from` to position `to`. Legs between stops that weren't neighbours before start as Car. */
export function moveStop(route: RouteStopDraft[], from: number, to: number): RouteStopDraft[] {
  if (from === to || from < 0 || from >= route.length) return route
  const next = [...route]
  const [stop] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, stop)
  return reconcileLegModes(route, next)
}

export function updateStop(route: RouteStopDraft[], key: string, patch: Partial<RouteStopDraft>): RouteStopDraft[] {
  return route.map((stop) => (stop.key === key ? { ...stop, ...patch } : stop))
}

/** Changes the mode of exactly one leg: the one that starts at `key`. */
export function setLegMode(route: RouteStopDraft[], key: string, mode: TransportMode): RouteStopDraft[] {
  return updateStop(route, key, { modeToNext: mode })
}

// ---------------------------------------------------------------- saving

export type RouteStopPayload = {
  id: string | null
  name: string
  address: string | null
  latitude: number | null
  longitude: number | null
  arrival_date: string | null
  departure_date: string | null
  arrival_time: string | null
  departure_time: string | null
  notes: string | null
  mode_to_next: TransportMode
}

/** Exactly what save_trip_route() receives. */
export function toPayload(route: RouteStopDraft[]): RouteStopPayload[] {
  return route.map((stop, index) => ({
    id: stop.id,
    name: stop.name.trim(),
    address: stop.address.trim() || null,
    latitude: stop.latitude,
    longitude: stop.longitude,
    arrival_date: stop.arrivalDate || null,
    departure_date: stop.departureDate || null,
    arrival_time: stop.arrivalTime || null,
    departure_time: stop.departureTime || null,
    notes: stop.notes.trim() || null,
    // The last stop has no outgoing leg; normalise so it never counts as a change.
    mode_to_next: index === route.length - 1 ? DEFAULT_MODE : stop.modeToNext,
  }))
}

/** True when the draft differs from what's saved (whitespace-only changes don't count). */
export function routesDiffer(a: RouteStopDraft[], b: RouteStopDraft[]): boolean {
  return JSON.stringify(toPayload(a)) !== JSON.stringify(toPayload(b))
}

// ---------------------------------------------------------------- validation (mirrors the database checks)

const optionalDate = z.string().refine((value) => value === '' || isIsoDate(value), 'Enter a valid date.')
const optionalTime = z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid time.')

const stopSchema = z
  .object({
    name: z.string().trim().min(1, 'Give this stop a name.').max(STOP_NAME_MAX, `Keep it under ${STOP_NAME_MAX} characters.`),
    address: z.string().trim().max(STOP_ADDRESS_MAX, `Keep the address under ${STOP_ADDRESS_MAX} characters.`),
    latitude: z.number().min(-90, 'Latitude must be between -90 and 90.').max(90, 'Latitude must be between -90 and 90.').nullable(),
    longitude: z.number().min(-180, 'Longitude must be between -180 and 180.').max(180, 'Longitude must be between -180 and 180.').nullable(),
    arrivalDate: optionalDate,
    departureDate: optionalDate,
    arrivalTime: optionalTime,
    departureTime: optionalTime,
    notes: z.string().max(STOP_NOTES_MAX, `Keep notes under ${STOP_NOTES_MAX} characters.`),
  })
  .refine((stop) => (stop.latitude === null) === (stop.longitude === null), {
    path: ['latitude'],
    message: 'Enter both latitude and longitude, or neither.',
  })
  .refine((stop) => !stop.arrivalTime || stop.arrivalDate, { path: ['arrivalDate'], message: 'Add the arrival date for this time.' })
  .refine((stop) => !stop.departureTime || stop.departureDate, {
    path: ['departureDate'],
    message: 'Add the departure date for this time.',
  })
  .refine(
    (stop) => {
      if (!isIsoDate(stop.arrivalDate) || !isIsoDate(stop.departureDate)) return true
      if (stop.departureDate !== stop.arrivalDate) return stop.departureDate > stop.arrivalDate
      return !stop.arrivalTime || !stop.departureTime || stop.departureTime >= stop.arrivalTime
    },
    { path: ['departureDate'], message: 'Departure can’t be before arrival.' },
  )

export type StopField =
  | 'name'
  | 'address'
  | 'latitude'
  | 'longitude'
  | 'arrivalDate'
  | 'departureDate'
  | 'arrivalTime'
  | 'departureTime'
  | 'notes'
export type StopErrors = Partial<Record<StopField, string>>
export type RouteValidation = { ok: boolean; stopErrors: Record<string, StopErrors>; routeError: string | null }

export function validateRoute(route: RouteStopDraft[]): RouteValidation {
  const stopErrors: Record<string, StopErrors> = {}
  for (const stop of route) {
    const result = stopSchema.safeParse(stop)
    if (result.success) continue
    const errors: StopErrors = {}
    for (const issue of result.error.issues) {
      const field = issue.path[0] as StopField | undefined
      if (field && !errors[field]) errors[field] = issue.message
    }
    stopErrors[stop.key] = errors
  }
  const routeError =
    route.length < MIN_STOPS
      ? 'A route needs at least a start and an end. Add another stop.'
      : route.length > MAX_STOPS
        ? `A route can have at most ${MAX_STOPS} stops.`
        : null
  return { ok: Object.keys(stopErrors).length === 0 && !routeError, stopErrors, routeError }
}

// ---------------------------------------------------------------- display helpers

type StayFields = Pick<RouteStopDraft, 'arrivalDate' | 'departureDate' | 'arrivalTime' | 'departureTime'>

/** Nights between planned arrival and departure dates, or null if either is missing/invalid. */
export function stayNights(stop: Pick<RouteStopDraft, 'arrivalDate' | 'departureDate'>): number | null {
  if (!isIsoDate(stop.arrivalDate) || !isIsoDate(stop.departureDate)) return null
  const nights = daysBetween(stop.arrivalDate, stop.departureDate)
  return nights >= 0 ? nights : null
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Minutes between arrival and departure when both dates AND times are set, else null. */
export function stayMinutes(stop: StayFields): number | null {
  const nights = stayNights(stop)
  if (nights === null || !stop.arrivalTime || !stop.departureTime) return null
  const minutes = nights * 24 * 60 + minutesOf(stop.departureTime) - minutesOf(stop.arrivalTime)
  return minutes >= 0 ? minutes : null
}

/** "3 nights", "Same-day stop", or with times "1 day 8 h 45 min" / "2 h 30 min". */
export function describeStay(stop: StayFields): string | null {
  const minutes = stayMinutes(stop)
  if (minutes !== null) {
    const days = Math.floor(minutes / 1440)
    const hours = Math.floor((minutes % 1440) / 60)
    const mins = minutes % 60
    const parts = [
      days > 0 && `${days} ${days === 1 ? 'day' : 'days'}`,
      hours > 0 && `${hours} h`,
      mins > 0 && `${mins} min`,
    ].filter(Boolean)
    return parts.length ? parts.join(' ') : 'Passing through'
  }
  const nights = stayNights(stop)
  if (nights === null) return null
  if (nights === 0) return 'Same-day stop'
  return `${nights} ${nights === 1 ? 'night' : 'nights'}`
}

const dayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function formatPoint(date: string, time: string): string | null {
  if (!date) return null
  const day = dayFormat.format(new Date(`${date}T00:00:00Z`))
  return time ? `${day}, ${time}` : day
}

/** "20 Dec, 09:30 → 21 Dec, 18:15", "From 20 Dec", "Until 21 Dec", or null. */
export function describeSchedule(stop: StayFields): string | null {
  const arrival = formatPoint(stop.arrivalDate, stop.arrivalTime)
  const departure = formatPoint(stop.departureDate, stop.departureTime)
  if (arrival && departure) return `${arrival} → ${departure}`
  if (arrival) return `Arrive ${arrival}`
  if (departure) return `Leave ${departure}`
  return null
}

export function hasLocation(stop: RouteStopDraft): stop is RouteStopDraft & { latitude: number; longitude: number } {
  return stop.latitude !== null && stop.longitude !== null
}

/**
 * Great-circle ("as the crow flies") distance in km. This is NOT a road or rail
 * distance: no routing service is used, and the UI labels it as straight-line.
 */
export function straightLineKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** "Start", "Stop 2", "End". */
export function stopRoleLabel(index: number, count: number): string {
  if (index === 0) return 'Start'
  if (index === count - 1 && count > 1) return 'End'
  return `Stop ${index + 1}`
}
