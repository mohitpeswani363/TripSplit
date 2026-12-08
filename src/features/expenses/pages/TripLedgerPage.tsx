import { lazy, Suspense } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { toTripErrorMessage } from '@/features/trips'
import { useAsyncData } from '@/hooks/useAsyncData'
import { formatPaise, sumPaise } from '@/lib/money'
import { getLedger } from '../api/ledgerApi'
import { ExpenseForm } from '../components/ExpenseForm'
import { ExpenseHistory } from '../components/ExpenseHistory'
import { SettlementPanel } from '../components/SettlementPanel'
import { SpendingChart } from '../components/SpendingChart'
import { calculateLedger, categories, uniqueMembers } from '../lib/ledger'

const ExpenseMap = lazy(() => import('../components/ExpenseMap'))
type Section = 'expenses' | 'settlements' | 'insights' | 'map'
const sections: Record<Section, string> = { expenses: 'Expenses', settlements: 'Settlements', insights: 'Insights', map: 'Map' }

export function TripLedgerPage({ section }: { section: Section }) {
  const { tripId = '' } = useParams()
  const { user } = useAuth()
  const validId = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(tripId)
  const result = useAsyncData(user ? `${user.id}:${tripId}` : null, () => validId ? getLedger(tripId) : Promise.resolve(null))
  if (!user || result.status === 'loading') return <p role="status" className="text-ink-300">Loading trip ledger…</p>
  if (result.status === 'error') {
    return <Alert tone="error" title="Could not load the trip ledger" action={<Button onClick={result.reload}>Retry</Button>}>
      {toTripErrorMessage(result.error)}
    </Alert>
  }
  const ledger = result.data
  if (!ledger) return <Alert tone="error">This trip is unavailable. <Link className="underline" to="/app/trips">Back to trips</Link></Alert>

  const names = new Map(uniqueMembers(ledger.members).map((member) => [member.user_id, member.display_name]))
  const name = (id: string) => names.get(id) ?? 'Traveller'
  const { balances, byCategory, byDay, byMember } = calculateLedger(ledger)

  return (
    <div className="space-y-6" aria-busy={result.refreshing}>
      <Link className="inline-block text-sm text-pulse-200 hover:underline" to={`/app/trips/${tripId}`}>← {ledger.trip.name}</Link>
      <PageHeader title={sections[section]} description={`${formatPaise(sumPaise([...byCategory.values()]))} in shared expenses`} />
      <nav aria-label="Trip ledger" className="flex flex-wrap gap-2">
        {Object.entries(sections).map(([path, label]) => (
          <NavLink key={path} to={`/app/trips/${tripId}/${path}`}
            className={({ isActive }) => `rounded-lg border px-4 py-2 text-sm ${isActive ? 'border-pulse-400/50 text-pulse-200' : 'border-white/10 text-ink-300 hover:text-ink-50'}`}>
            {label}
          </NavLink>
        ))}
      </nav>
      {section === 'expenses' && <>
        <ExpenseForm key={tripId} ledger={ledger} userId={user.id} onSaved={result.reload} />
        <ExpenseHistory expenses={ledger.expenses} name={name} />
      </>}
      {section === 'settlements' &&
        <SettlementPanel key={tripId} ledger={ledger} balances={balances} userId={user.id} name={name} onSaved={result.reload} />}
      {section === 'map' && <Suspense fallback={<p role="status" className="text-ink-300">Loading map…</p>}>
        <ExpenseMap key={tripId} expenses={ledger.expenses} />
      </Suspense>}
      {section === 'insights' && <div className="grid gap-4 lg:grid-cols-3">
        <SpendingChart title="Spending by category" rows={[...byCategory].sort((a, b) => b[1] - a[1]).map(([id, amount]) => ({ id, label: categories[id], amount }))} />
        <SpendingChart title="Shares by person" rows={[...byMember].sort((a, b) => b[1] - a[1]).map(([id, amount]) => ({ id, label: name(id), amount }))} />
        <SpendingChart title="Spending by day" rows={[...byDay].reverse().map(([id, amount]) => ({ id, label: id, amount }))} />
      </div>}
    </div>
  )
}
