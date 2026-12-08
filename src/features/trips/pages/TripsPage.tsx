import { KeyRound, Plane, Plus, RotateCw } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { TripGrid, TripGridSkeleton } from '../components/TripGrid'
import { useMyTrips } from '../hooks/useMyTrips'
import { getTripPhase, todayIso } from '../lib/tripDates'
import { toTripErrorMessage } from '../lib/tripErrors'
import type { TripSummary } from '../types'

export function TripsPage() {
  const trips = useMyTrips()

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Your journeys"
        title="Trips"
        description="Every trip you’re a member of: upcoming, ongoing and past."
        actions={
          <>
            <ButtonLink to="/app/join" variant="secondary">
              <KeyRound className="size-4" aria-hidden />
              Join with code
            </ButtonLink>
            <ButtonLink to="/app/trips/new" variant="primary">
              <Plus className="size-4" aria-hidden />
              New trip
            </ButtonLink>
          </>
        }
      />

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

      {trips.status === 'ready' &&
        (trips.data.length === 0 ? (
          <Card>
            <EmptyState
              icon={Plane}
              title="No trips yet"
              description="Create a trip to start planning. Only you and the people you add will be able to see it."
              action={
                <ButtonLink to="/app/trips/new" variant="secondary">
                  <Plus className="size-4" aria-hidden />
                  Create your first trip
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <TripSections trips={trips.data} />
        ))}
    </div>
  )
}

function TripSections({ trips }: { trips: TripSummary[] }) {
  const today = todayIso()
  const current = trips.filter((trip) => {
    const phase = getTripPhase(trip, today)
    return phase === 'ongoing' || phase === 'upcoming' || phase === 'undated'
  })
  // Most recent first for trips that are over.
  const past = trips
    .filter((trip) => !current.includes(trip))
    .sort((a, b) => (b.end_date ?? '').localeCompare(a.end_date ?? ''))

  return (
    <div className="space-y-12">
      {current.length > 0 && (
        <section aria-labelledby="current-trips-heading">
          <h2 id="current-trips-heading" className="mb-5 font-display text-2xl text-ink-50">
            Upcoming &amp; ongoing
          </h2>
          <TripGrid trips={current} today={today} />
        </section>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past-trips-heading">
          <h2 id="past-trips-heading" className="mb-5 font-display text-2xl text-ink-50">
            Past trips
          </h2>
          <TripGrid trips={past} today={today} />
        </section>
      )}
    </div>
  )
}
