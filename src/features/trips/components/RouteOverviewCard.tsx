import { Route } from 'lucide-react'
import type { Trip } from '@/types/database'
import type { TripDetails } from '../types'
import { formatTripDates } from '../lib/tripDates'
import { DetailSection } from './DetailSection'
import { TripRoute } from './TripRoute'

/** Origin → destination, plus any itinerary stops saved for the trip. */
export function RouteOverviewCard({ trip, stops }: { trip: Trip; stops: TripDetails['stops'] }) {
  const stopCount = `${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}`
  return (
    <DetailSection title="Route overview" icon={Route} meta={stops.length > 0 ? stopCount : undefined}>
      <TripRoute size="lg" origin={trip.origin} destination={trip.destination} />

      {stops.length > 0 ? (
        <ol className="mt-7 space-y-0 border-t border-white/[0.06] pt-5">
          {stops.map((stop, index) => (
            <li key={stop.id} className="relative flex gap-4 pb-5 last:pb-0">
              {index < stops.length - 1 && (
                <span className="absolute left-[0.6875rem] top-6 h-[calc(100%-1rem)] w-px bg-white/10" aria-hidden />
              )}
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-pulse-400/40 bg-pulse-600/10 font-mono text-[0.65rem] text-pulse-200">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-50">{stop.name}</p>
                {(stop.arrival_date || stop.departure_date) && (
                  <p className="tabular mt-0.5 text-xs text-ink-400">
                    {formatTripDates(stop.arrival_date, stop.departure_date)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-7 border-t border-white/[0.06] pt-5 text-sm leading-relaxed text-ink-400">
          No stops added between {trip.origin ?? 'the origin'} and {trip.destination ?? 'the destination'} yet.
          Itinerary planning arrives in a later milestone.
        </p>
      )}
    </DetailSection>
  )
}
