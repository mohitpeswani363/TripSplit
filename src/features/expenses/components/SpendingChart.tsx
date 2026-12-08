import { Card } from '@/components/ui/Card'
import { formatPaise } from '@/lib/money'

export function SpendingChart({ title, rows }: { title: string; rows: { id: string; label: string; amount: number }[] }) {
  const largest = rows.reduce((max, row) => Math.max(max, row.amount), 1)
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-2xl text-ink-50">{title}</h2>
      {rows.length ? (
        <ul className="mt-4 space-y-4">
          {rows.map(({ id, label, amount }) => (
            <li key={id}>
              <div className="flex justify-between gap-3 text-sm text-ink-200">
                <span>{label}</span><span className="font-mono tabular-nums">{formatPaise(amount)}</span>
              </div>
              <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-void-700">
                <div className="h-full rounded-full bg-pulse-400" style={{ width: `${amount / largest * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-ink-300">No spending recorded yet.</p>}
    </Card>
  )
}
