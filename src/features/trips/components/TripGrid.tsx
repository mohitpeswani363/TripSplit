import { Card } from '@/components/ui/Card'
import type { TripSummary } from '../types'
import { TripCard } from './TripCard'

const GRID = 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3'

export function TripGrid({ trips, today }: { trips: TripSummary[]; today: string }) {
  return (
    <ul className={GRID}>
      {trips.map((trip) => (
        <li key={trip.id}>
          <TripCard trip={trip} today={today} />
        </li>
      ))}
    </ul>
  )
}

/** Placeholder cards while trips load. */
export function TripGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className={GRID} role="status" aria-label="Loading trips">
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="p-5" aria-hidden>
          <div className="h-6 w-24 animate-pulse rounded-full bg-white/[0.06] motion-reduce:animate-none" />
          <div className="mt-5 h-7 w-3/4 animate-pulse rounded bg-white/[0.07] motion-reduce:animate-none" />
          <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-white/[0.05] motion-reduce:animate-none" />
          <div className="mt-6 h-4 w-full animate-pulse rounded bg-white/[0.04] motion-reduce:animate-none" />
        </Card>
      ))}
    </div>
  )
}
