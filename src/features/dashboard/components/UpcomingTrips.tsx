import { ArrowRight, Plane, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'

/**
 * Upcoming trips section. Trips are not stored anywhere yet, so this shows
 * the empty state. A later milestone will load real trips from Supabase.
 */
export function UpcomingTrips() {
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
          className="hidden items-center gap-1.5 text-sm font-medium text-ink-300 transition-colors hover:text-ink-50 sm:inline-flex"
        >
          View all
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <Card>
        <EmptyState
          icon={Plane}
          title="No upcoming trips yet"
          description="Create your first trip and invite your friends. Shared expenses, balances and settlements will all live here."
          action={
            <ButtonLink to="/app/trips/new" variant="primary">
              <Plus className="size-4" aria-hidden />
              Create your first trip
            </ButtonLink>
          }
        />
      </Card>
    </section>
  )
}
