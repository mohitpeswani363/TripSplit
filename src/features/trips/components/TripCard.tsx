import { ArrowRight, CalendarDays, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { describeTiming, formatTripDates, getTripPhase } from '../lib/tripDates'
import type { TripSummary } from '../types'
import { TripRoute } from './TripRoute'
import { TripStatusBadge } from './TripStatusBadge'

/** A real trip from Supabase: name, route, dates, members, status and a link to the trip. */
export function TripCard({ trip, today }: { trip: TripSummary; today: string }) {
  const phase = getTripPhase(trip, today)
  const timing = describeTiming(trip, today)
  const members = `${trip.memberCount} ${trip.memberCount === 1 ? 'member' : 'members'}`

  return (
    <Card className="group relative flex h-full flex-col p-5 transition-[border-color,transform,box-shadow] duration-300 hover:border-white/[0.16] hover:shadow-pulse motion-safe:hover:-translate-y-0.5">
      <div className="flex items-center justify-between gap-3">
        <TripStatusBadge phase={phase} />
        {timing && <span className="tabular font-mono text-[0.7rem] text-ink-400">{timing}</span>}
      </div>

      <h3 className="mt-4 line-clamp-2 font-display text-2xl leading-tight text-ink-50">{trip.name}</h3>
      <TripRoute origin={trip.origin} destination={trip.destination} className="mt-3" />

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4 text-sm text-ink-300">
        <div className="flex min-w-0 items-center gap-2">
          <dt className="sr-only">Dates</dt>
          <CalendarDays className="size-4 shrink-0 text-ink-400" aria-hidden />
          <dd className="tabular truncate">{formatTripDates(trip.start_date, trip.end_date)}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <dt className="sr-only">Members</dt>
          <Users className="size-4 shrink-0 text-ink-400" aria-hidden />
          <dd className="tabular">{members}</dd>
        </div>
      </dl>

      <Link
        to={`/app/trips/${trip.id}`}
        aria-label={`View trip: ${trip.name}`}
        className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-medium text-pulse-200 transition-colors after:absolute after:inset-0 after:rounded-xl group-hover:text-ink-50"
      >
        View trip
        <ArrowRight
          className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </Card>
  )
}
