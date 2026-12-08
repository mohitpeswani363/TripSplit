import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { toTripErrorMessage, useMyTrips } from '@/features/trips'

const titles = { expenses: 'Expenses', settlements: 'Settlements', map: 'Trip map' }

export function LedgerTripsPage({ section }: { section: 'expenses' | 'settlements' | 'map' }) {
  const result = useMyTrips()
  return (
    <div className="space-y-6">
      <PageHeader title={titles[section]} description="Choose a trip to view its ledger." />
      {result.status === 'loading' && <p role="status" className="text-ink-300">Loading trips…</p>}
      {result.status === 'error' && <Alert tone="error" action={<Button onClick={result.reload}>Retry</Button>}>
        {toTripErrorMessage(result.error)}
      </Alert>}
      {result.status === 'ready' && (result.data.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {result.data.map((trip) => <li key={trip.id}>
            <Link className="block rounded-xl border border-white/10 bg-void-900 p-4 text-ink-50 hover:border-pulse-400/40"
              to={`/app/trips/${trip.id}/${section}`}>{trip.name}</Link>
          </li>)}
        </ul>
      ) : <p className="text-ink-300">No trips yet. <Link to="/app/trips/new" className="text-pulse-200 underline">Create a trip</Link></p>)}
    </div>
  )
}
