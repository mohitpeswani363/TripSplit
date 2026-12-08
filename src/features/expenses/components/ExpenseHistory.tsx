import { Card } from '@/components/ui/Card'
import { formatPaise } from '@/lib/money'
import { categories, type Expense } from '../lib/ledger'

const splitLabel = { equal: 'Equal amounts', exact: 'Exact amounts', shares: 'Fixed shares' }

export function ExpenseHistory({ expenses, name }: { expenses: Expense[]; name: (id: string) => string }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-2xl text-ink-50">Expense history</h2>
      {expenses.length ? (
        <ul className="mt-3 divide-y divide-white/10">
          {expenses.map((expense) => (
            <li key={expense.id} className="py-3">
              <details>
                <summary className="cursor-pointer text-ink-100">
                  <span className="ml-2 font-medium">{expense.title}</span>
                  <span className="ml-3 font-mono tabular-nums">{formatPaise(expense.amount_paise)}</span>
                  <span className="ml-3 text-sm text-ink-400">{categories[expense.category]} · {expense.spent_on}</span>
                </summary>
                <div className="mt-2 space-y-1 pl-6 text-sm text-ink-300">
                  <p>Paid by {name(expense.paid_by)} · {splitLabel[expense.split_method]}</p>
                  {expense.location_name && <p>{expense.location_name}</p>}
                  {expense.notes && <p className="whitespace-pre-wrap">{expense.notes}</p>}
                  <ul className="mt-2 space-y-1">
                    {expense.shares.map((share) => (
                      <li key={share.user_id}>{name(share.user_id)} · {formatPaise(share.share_paise)}</li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-ink-300">No expenses recorded yet.</p>}
    </Card>
  )
}
