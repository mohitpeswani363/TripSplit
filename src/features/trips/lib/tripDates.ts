import type { Trip } from '@/types/database'

/**
 * Where a trip is in time. Worked out from its dates (and the archived status),
 * relative to the viewer's local "today".
 */
export type TripPhase = 'upcoming' | 'ongoing' | 'past' | 'undated' | 'archived'

export const TRIP_PHASE_LABELS: Record<TripPhase, string> = {
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  past: 'Completed',
  undated: 'Dates not set',
  archived: 'Archived',
}

type TripTiming = Pick<Trip, 'status' | 'start_date' | 'end_date'>

const DAY_MS = 86_400_000

/** Today's date in the viewer's time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** Database dates are plain calendar dates; treat them as UTC midnight so no time zone shifts them. */
function toUtcDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

/** Whole days from one YYYY-MM-DD date to another (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / DAY_MS)
}

/** Number of calendar days a trip covers, counting both the first and last day. */
export function tripLengthDays(startDate: string, endDate: string): number {
  return daysBetween(startDate, endDate) + 1
}

export function getTripPhase(trip: TripTiming, today = todayIso()): TripPhase {
  if (trip.status === 'archived') return 'archived'
  if (trip.status === 'completed') return 'past'
  if (!trip.start_date || !trip.end_date) return 'undated'
  if (today < trip.start_date) return 'upcoming'
  if (today > trip.end_date) return 'past'
  return 'ongoing'
}

/** Short relative note such as "Starts in 12 days" or "Day 2 of 5". */
export function describeTiming(trip: TripTiming, today = todayIso()): string | null {
  const phase = getTripPhase(trip, today)
  if (!trip.start_date || !trip.end_date) return null

  if (phase === 'upcoming') {
    const days = daysBetween(today, trip.start_date)
    return days === 1 ? 'Starts tomorrow' : `Starts in ${days} days`
  }
  if (phase === 'ongoing') {
    return `Day ${daysBetween(trip.start_date, today) + 1} of ${tripLengthDays(trip.start_date, trip.end_date)}`
  }
  return null
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "12 Jan 2027", or a range such as "12–18 Jan 2027". */
export function formatTripDates(startDate: string | null, endDate: string | null): string {
  if (startDate && endDate) return dateFormat.formatRange(toUtcDate(startDate), toUtcDate(endDate))
  if (startDate) return `From ${dateFormat.format(toUtcDate(startDate))}`
  if (endDate) return `Until ${dateFormat.format(toUtcDate(endDate))}`
  return 'Dates not set'
}

/** Formats a database timestamp (e.g. created_at) as a calendar date in the viewer's time zone. */
export function formatTimestampDate(timestamp: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(timestamp),
  )
}
