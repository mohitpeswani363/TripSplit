import { ArrowRight, Plane, Plus, RotateCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  TripGrid,
  TripGridSkeleton,
  getTripPhase,
  toTripErrorMessage,
  todayIso,
  useMyTrips,
  type TripSummary,
} from '@/features/trips'

const MAX_TRIPS = 3

/** The signed-in user's ongoing and upcoming trips, loaded from Supabase (RLS: only trips they belong to). */
export function UpcomingTrips() {
  const trips = useMyTrips()

  return (
    <section aria-labelledby="upcoming-trips-heading">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 id="upcoming-trips-heading" className="font-display text-3xl tracking-tight text-ink-50">
            Upcoming trips
          </h2>
          <p className="mt-1 text-sm text-ink-300">Your next adventures, at a glance.</p>
        </div>
        <Link
          to="/app/trips"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-300 transition-colors hover:text-ink-50"
        >
          View all
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      {trips.status === 'loading' && <TripGridSkeleton />}

      {trips.status === 'error' && (
        <Alert
          tone="error"
          title="We couldn’t load your trips"
          action={
            <Button variant="secondary" size="sm" onClick={trips.reload}>
              <RotateCw className="size-4" aria-hidden />
              Try again
            </Button>
          }
        >
          {toTripErrorMessage(trips.error)}
        </Alert>
      )}

      {trips.status === 'ready' && <UpcomingList trips={trips.data} />}
    </section>
  )
}

function UpcomingList({ trips }: { trips: TripSummary[] }) {
  const today = todayIso()
  // Trips arrive soonest first, so ongoing trips come before upcoming ones.
  const upcoming = trips
    .filter((trip) => {
      const phase = getTripPhase(trip, today)
      return phase === 'ongoing' || phase === 'upcoming'
    })
    .slice(0, MAX_TRIPS)

  if (upcoming.length > 0) return <TripGrid trips={upcoming} today={today} />

  const hasTrips = trips.length > 0
  return (
    <Card>
      <EmptyState
        icon={Plane}
        title={hasTrips ? 'Nothing coming up' : 'No upcoming trips yet'}
        description={
          hasTrips
            ? 'You have no ongoing or upcoming trips. Your other trips are under Trips.'
            : 'Create your first trip and invite your friends. Shared expenses, balances and settlements will all live here.'
        }
        action={
          <ButtonLink to="/app/trips/new" variant="primary">
            <Plus className="size-4" aria-hidden />
            {hasTrips ? 'Plan another trip' : 'Create your first trip'}
          </ButtonLink>
        }
      />
    </Card>
  )
}
