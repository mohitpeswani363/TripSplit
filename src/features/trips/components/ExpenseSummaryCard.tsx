import { ReceiptText } from 'lucide-react'
import { formatPaise } from '@/lib/money'
import type { TripExpenseSummary } from '../types'
import { DetailSection } from './DetailSection'

/** Totals from the trip's real expense rows. With no expenses, it says so: no placeholder figures. */
export function ExpenseSummaryCard({ summary }: { summary: TripExpenseSummary }) {
  if (summary.count === 0) {
    return (
      <DetailSection title="Expense summary" icon={ReceiptText}>
        <p className="font-display text-2xl text-ink-50">No expenses logged yet</p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-400">
          Open Expenses to record the first shared cost.
        </p>
      </DetailSection>
    )
  }

  const count = `${summary.count} ${summary.count === 1 ? 'expense' : 'expenses'}`
  return (
    <DetailSection title="Expense summary" icon={ReceiptText} meta={count}>
      <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-ink-400">Total spent</p>
      <p className="tabular mt-2 font-mono text-4xl text-ink-50">{formatPaise(summary.totalPaise)}</p>
    </DetailSection>
  )
}
