import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/TextField'
import { toTripErrorMessage } from '@/features/trips'
import { sumPaise } from '@/lib/money'
import type { ExpenseCategory, SplitMethod } from '@/types/database'
import { recordExpense } from '../api/ledgerApi'
import { categories, ledgerToday, membersOnDate, parsePaise, type Ledger } from '../lib/ledger'

const selectClass = 'mt-2 block h-12 w-full rounded-lg border border-white/10 bg-void-800 px-3 text-ink-50'

export function ExpenseForm({ ledger, userId, onSaved }: { ledger: Ledger; userId: string; onSaved: () => void }) {
  const [date, setDate] = useState(ledgerToday)
  const [payer, setPayer] = useState(userId)
  const [split, setSplit] = useState<SplitMethod>('equal')
  const [excluded, setExcluded] = useState<string[]>([])
  const [id, setId] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const eligible = membersOnDate(ledger.members, date)
  const payerId = eligible.some((member) => member.user_id === payer) ? payer : ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const value = (key: string) => String(fields.get(key) ?? '').trim()
    setError(undefined)
    setBusy(true)
    try {
      const total = parsePaise(value('amount'))
      if (total === 0) throw new Error('Enter an amount greater than zero.')
      const participants = eligible.filter((member) => !excluded.includes(member.user_id))
        .map(({ user_id }) => {
          if (split === 'equal') return { user_id, weight: 1 }
          const raw = value(user_id)
          if (split === 'exact') return { user_id, weight: parsePaise(raw) }
          if (!/^[1-9]\d{0,5}$/.test(raw)) throw new Error('Enter a whole number from 1 to 999,999 for each selected person.')
          return { user_id, weight: Number(raw) }
        })
      if (!participants.length) throw new Error('Choose at least one person.')
      if (split === 'exact' && sumPaise(participants.map(({ weight }) => weight)) !== total) {
        throw new Error('The exact amounts must add up to the expense total.')
      }
      await recordExpense({
        p_id: id, p_trip_id: ledger.trip.id, p_paid_by: payerId, p_title: value('title'),
        p_amount_paise: total, p_category: value('category') as ExpenseCategory, p_spent_on: date,
        p_split_method: split, p_participants: participants, p_location_name: value('location'),
        p_notes: value('notes'), p_stop_id: value('stop') || undefined,
      })
      form.reset()
      setId(crypto.randomUUID())
      onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : toTripErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-2xl text-ink-50">Add an expense</h2>
      <form className="mt-4" onSubmit={submit}>
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          <TextField name="title" label="Description" maxLength={120} required />
          <TextField name="amount" label="Amount (₹)" inputMode="decimal" required />
          <TextField name="date" label="Expense date" type="date" value={date} max={ledgerToday()} required
            onChange={(event) => { setDate(event.target.value); setExcluded([]) }} />
          <label className="text-sm text-ink-200">Paid by
            <select className={selectClass} value={payerId} onChange={(event) => setPayer(event.target.value)} required>
              <option value="">Choose a payer</option>
              {eligible.map((member) => <option key={member.user_id} value={member.user_id}>{member.display_name}</option>)}
            </select>
          </label>
          <label className="text-sm text-ink-200">Category
            <select name="category" className={selectClass} defaultValue="other">
              {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm text-ink-200">Split method
            <select className={selectClass} value={split} onChange={(event) => setSplit(event.target.value as SplitMethod)}>
              <option value="equal">Equal amounts</option>
              <option value="exact">Exact amounts</option>
              <option value="shares">Fixed shares (weights)</option>
            </select>
          </label>
          <fieldset className="grid gap-3 rounded-lg border border-white/10 px-4 pb-4 sm:col-span-2">
            <legend className="px-1 text-sm text-ink-200">Split between</legend>
            <p className="text-sm text-ink-400">People who belonged to the trip on this date are eligible. Join and leave dates both count.</p>
            {eligible.length === 0 && <p className="text-sm text-ink-300">Nobody belonged to the trip on this date.</p>}
            {eligible.map(({ user_id, display_name }) => {
              const included = !excluded.includes(user_id)
              return (
                <div key={user_id} className="grid items-center gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm text-ink-100">
                    <input type="checkbox" checked={included} onChange={() => setExcluded((current) =>
                      included ? [...current, user_id] : current.filter((id) => id !== user_id))} />
                    {display_name}
                  </label>
                  {included && split !== 'equal' && (
                    <TextField key={split} label={split === 'exact' ? `${display_name}’s amount (₹)` : `${display_name}’s shares`}
                      name={user_id} inputMode={split === 'exact' ? 'decimal' : 'numeric'}
                      defaultValue={split === 'shares' ? '1' : undefined} required />
                  )}
                </div>
              )
            })}
          </fieldset>
          <TextField label="Location (optional)" name="location" maxLength={160} />
          {ledger.stops.length > 0 && <label className="text-sm text-ink-200">Pin to an itinerary stop (optional)
            <select name="stop" className={selectClass}>
              <option value="">No map pin</option>
              {ledger.stops.map((stop) => <option key={stop.id} value={stop.id}>{stop.name}</option>)}
            </select>
          </label>}
          <TextField label="Notes (optional)" name="notes" maxLength={1000} />
          <div className="sm:col-span-2">
            {error && <Alert tone="error" className="mb-3">{error}</Alert>}
            <Button type="submit" disabled={busy || !eligible.length}>{busy ? 'Saving…' : 'Save expense'}</Button>
          </div>
        </fieldset>
      </form>
    </Card>
  )
}
