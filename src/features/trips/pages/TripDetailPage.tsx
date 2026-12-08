import { Compass, RotateCw } from 'lucide-react'
import { useLocation, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { BackLink } from '../components/BackLink'
import { ManageTrip } from '../components/ManageTrip'
import type { TripCreatedState } from '../components/CreateTripForm'
import { ExpenseSummaryCard } from '../components/ExpenseSummaryCard'
import { RouteOverviewCard } from '../components/RouteOverviewCard'
import { TripActivityCard } from '../components/TripActivityCard'
import { TripInfoCard } from '../components/TripInfoCard'
import { TripMembersCard } from '../components/TripMembersCard'
import { TripSectionLinks } from '../components/TripSectionLinks'
import { TripStatusBadge } from '../components/TripStatusBadge'
import { useTripDetails } from '../hooks/useTripDetails'
import { describeTiming, formatTripDates, getTripPhase, todayIso } from '../lib/tripDates'
import { toTripErrorMessage } from '../lib/tripErrors'
import type { TripDetails } from '../types'

export function TripDetailPage() {
  const { tripId = '' } = useParams()
  const details = useTripDetails(tripId)

  return (
    <div className="space-y-8">
      <BackLink to="/app/trips">All trips</BackLink>

      {details.status === 'loading' && <TripDetailSkeleton />}

      {details.status === 'error' && (
        <Alert
          tone="error"
          title="We couldn’t load this trip"
          action={
            <Button variant="secondary" size="sm" onClick={details.reload}>
              <RotateCw className="size-4" aria-hidden />
              Try again
            </Button>
          }
        >
          {toTripErrorMessage(details.error)}
        </Alert>
      )}

      {details.status === 'ready' &&
        (details.data ? <TripDetailView details={details.data} onChanged={details.reload} /> : <TripNotFound />)}
    </div>
  )
}

function TripDetailView({ details, onChanged }: { details: TripDetails; onChanged: () => void }) {
  const { user } = useAuth()
  const location = useLocation()
  const pageState = location.state as (Partial<TripCreatedState> & { joined?: boolean }) | null
  const justCreated = pageState?.created === true
  const justJoined = pageState?.joined === true
  const { trip, members, stops, expenses, activity, names } = details
  const today = todayIso()
  const timing = describeTiming(trip, today)

  return (
    <>
      {justCreated && (
        <Alert tone="success" title="Trip created">
          It’s saved to your account, and you’re its admin.
        </Alert>
      )}
      {justJoined && (
        <Alert tone="success" title="You joined the trip">
          Welcome aboard. You’re now a member of {trip.name}.
        </Alert>
      )}

      <section
        aria-labelledby="trip-heading"
        className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-void-900 px-6 py-9 shadow-panel sm:px-10 sm:py-11"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_120%_at_100%_0%,rgb(49_91_255/0.18),transparent_70%)]"
          aria-hidden
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <TripStatusBadge phase={getTripPhase(trip, today)} />
            {timing && <span className="tabular font-mono text-xs text-ink-400">{timing}</span>}
          </div>
          <h1
            id="trip-heading"
            className="mt-5 break-words font-display text-4xl leading-[1.05] tracking-tight text-ink-50 sm:text-6xl"
          >
            {trip.name}
          </h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-300 sm:text-lg">
            <span>
              {trip.origin ?? 'Origin not set'}
              <span className="mx-2 text-ember-300" aria-hidden>
                →
              </span>
              <span className="sr-only"> to </span>
              {trip.destination ?? 'Destination not set'}
            </span>
            <span className="tabular text-ink-400">{formatTripDates(trip.start_date, trip.end_date)}</span>
          </p>
        </div>
      </section>

      {members.some((member) => member.userId === user?.id && member.role === 'admin' && !member.leftAt) &&
        <ManageTrip key={trip.id} trip={trip} onChanged={onChanged} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <RouteOverviewCard trip={trip} stops={stops} />
          <ExpenseSummaryCard summary={expenses} />
          <TripSectionLinks tripId={trip.id} />
        </div>
        <div className="space-y-6">
          <TripInfoCard trip={trip} />
          <TripMembersCard
            tripId={trip.id}
            tripName={trip.name}
            members={members}
            currentUserId={user?.id ?? ''}
            onChanged={onChanged}
          />
          <TripActivityCard activity={activity} names={names} currentUserId={user?.id ?? ''} />
        </div>
      </div>
    </>
  )
}

/** Shown when the trip doesn't exist OR the user isn't a member (RLS makes both look the same). */
function TripNotFound() {
  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="Trip not found"
        description="This trip doesn’t exist, or you’re not a member of it. Ask the trip admin to add you."
        action={
          <ButtonLink to="/app/trips" variant="secondary">
            Back to my trips
          </ButtonLink>
        }
      />
    </Card>
  )
}

function TripDetailSkeleton() {
  const block = 'animate-pulse rounded bg-white/[0.06] motion-reduce:animate-none'
  return (
    <div className="space-y-6" role="status" aria-label="Loading trip">
      <Card className="px-6 py-9 sm:px-10" aria-hidden>
        <div className={`h-6 w-28 rounded-full ${block}`} />
        <div className={`mt-6 h-12 w-2/3 ${block}`} />
        <div className={`mt-5 h-5 w-1/2 ${block}`} />
      </Card>
      <div className="grid gap-6 lg:grid-cols-3" aria-hidden>
        <Card className="h-56 p-6 lg:col-span-2">
          <div className={`h-5 w-40 ${block}`} />
        </Card>
        <Card className="h-56 p-6">
          <div className={`h-5 w-32 ${block}`} />
        </Card>
      </div>
    </div>
  )
}
