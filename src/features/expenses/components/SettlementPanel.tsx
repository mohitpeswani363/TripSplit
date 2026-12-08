import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/TextField'
import { toTripErrorMessage } from '@/features/trips'
import { formatPaise } from '@/lib/money'
import { recordSettlement } from '../api/ledgerApi'
import { ledgerToday, parsePaise, suggestPayments, uniqueMembers, type Ledger, type SuggestedPayment } from '../lib/ledger'

type Props = {
  ledger: Ledger
  balances: ReadonlyMap<string, number>
  userId: string
  name: (id: string) => string
  onSaved: () => void
}
type Draft = { id: string; suggested?: SuggestedPayment }

export function SettlementPanel({ ledger, balances, userId, name, onSaved }: Props) {
  const [draft, setDraft] = useState<Draft>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const admin = ledger.members.some((member) => member.user_id === userId && member.role === 'admin' && !member.left_on)
  const suggestions = suggestPayments(balances)
  const members = uniqueMembers(ledger.members)
  const fieldClass = 'mt-2 block h-12 w-full rounded-lg border border-white/10 bg-void-800 px-3 text-ink-50'
  const suggested = draft?.suggested

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || busy) return
    const fields = new FormData(event.currentTarget)
    setError(undefined)
    setBusy(true)
    try {
      const amount = parsePaise(String(fields.get('amount')))
      const from = suggested?.from ?? String(fields.get('from'))
      const to = suggested?.to ?? String(fields.get('to'))
      if (from === to) throw new Error('Choose two different people.')
      if (!admin && from !== userId && to !== userId) throw new Error('You can record a payment you sent or received.')
      if (amount === 0) throw new Error('Enter an amount greater than zero.')
      await recordSettlement({
        id: draft.id, trip_id: ledger.trip.id, from_user_id: from, to_user_id: to,
        amount_paise: amount, settled_on: String(fields.get('date')), note: String(fields.get('note')).trim() || null,
      })
      setDraft(undefined)
      onSaved()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : toTripErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-2xl text-ink-50">Balances</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {[...balances].map(([id, amount]) => (
            <li key={id} className="flex justify-between gap-4 py-2 text-sm text-ink-200">
              <span>{name(id)}</span>
              <span className="text-right font-mono tabular-nums">
                {amount === 0 ? 'Settled' : `${amount > 0 ? 'Gets back' : 'Owes'} ${formatPaise(Math.abs(amount))}`}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-2xl text-ink-50">Suggested payments</h2>
        {suggestions.length === 0 && <p className="mt-3 text-sm text-ink-300">Everyone is settled up.</p>}
        {suggestions.length > 0 && (
          <ul className="mt-3 divide-y divide-white/10">
            {suggestions.map((payment) => (
              <li key={`${payment.from}:${payment.to}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-ink-200">
                <span>{name(payment.from)} pays {name(payment.to)} <strong className="font-mono text-ink-50">{formatPaise(payment.amount)}</strong></span>
                {(admin || userId === payment.from || userId === payment.to) &&
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => {
                    setError(undefined)
                    setDraft({ suggested: payment, id: crypto.randomUUID() })
                  }}>Record payment</Button>}
              </li>
            ))}
          </ul>
        )}
        {!draft && members.length > 1 && <Button type="button" variant="secondary" className="mt-3" onClick={() => {
          setError(undefined)
          setDraft({ id: crypto.randomUUID() })
        }}>Record another payment</Button>}
        {draft && (
          <form key={draft.id} onSubmit={submit} className="mt-4 rounded-lg border border-white/10 p-4">
            <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-2 text-sm text-ink-100">{suggested ? `${name(suggested.from)} paid ${name(suggested.to)}` : 'Payment details'}</legend>
              {!suggested && (['from', 'to'] as const).map((field) => (
                <label key={field} className="text-sm text-ink-200">{field === 'from' ? 'Paid by' : 'Paid to'}
                  <select name={field} className={fieldClass} defaultValue={field === 'from' ? userId : ''} required>
                    <option value="">Choose a person</option>
                    {members.map((member) => <option key={member.user_id} value={member.user_id}>{member.display_name}</option>)}
                  </select>
                </label>
              ))}
              <TextField name="amount" label="Amount paid (₹)" inputMode="decimal"
                defaultValue={suggested ? (Math.min(suggested.amount, 100_000_000_000) / 100).toFixed(2) : undefined} required />
              <TextField name="date" type="date" label="Payment date" defaultValue={ledgerToday()} max={ledgerToday()} required />
              <TextField name="note" label="Note (optional)" maxLength={500} className="sm:col-span-2" />
              {error && <Alert tone="error" className="sm:col-span-2">{error}</Alert>}
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="submit">{busy ? 'Recording…' : 'Save payment'}</Button>
                <Button type="button" variant="secondary" onClick={() => setDraft(undefined)}>Cancel</Button>
              </div>
            </fieldset>
          </form>
        )}
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-2xl text-ink-50">Payment history</h2>
        {ledger.settlements.length ? (
          <ul className="mt-3 divide-y divide-white/10">
            {ledger.settlements.map((payment) => (
              <li key={payment.id} className="py-3 text-sm text-ink-200">
                <p>{name(payment.from_user_id)} paid {name(payment.to_user_id)} <strong>{formatPaise(payment.amount_paise)}</strong></p>
                <p className="text-ink-400"><time dateTime={payment.settled_on}>{payment.settled_on}</time>{payment.note && ` · ${payment.note}`}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-ink-300">No payments recorded yet.</p>}
      </Card>
    </>
  )
}
