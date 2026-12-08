import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/TextField'
import type { Trip } from '@/types/database'
import { deleteTrip } from '../api/tripsApi'
import { toTripErrorMessage } from '../lib/tripErrors'
import { CreateTripForm } from './CreateTripForm'

export function ManageTrip({ trip, onChanged }: { trip: Trip; onChanged: () => void }) {
  const [action, setAction] = useState<'edit' | 'delete' | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function remove(event: FormEvent) {
    event.preventDefault()
    if (busy || confirmation !== trip.name) return
    setBusy(true)
    try {
      await deleteTrip(trip)
      navigate('/app/trips', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : toTripErrorMessage(cause))
      setBusy(false)
    }
  }

  if (action === 'edit') return <CreateTripForm edit={{
    trip, onClose: () => setAction(null), onSaved: () => { setAction(null); onChanged() },
  }} />
  if (action === 'delete') return (
    <Card className="p-6">
      <form onSubmit={remove} className="max-w-xl space-y-4">
        <h2 className="font-display text-2xl">Delete this trip?</h2>
        <p className="text-sm text-ink-300">This permanently deletes the itinerary, invitations, expenses and payments for everyone on the trip.</p>
        <TextField label={`Type “${trip.name}” to confirm`} value={confirmation} autoComplete="off"
          onChange={(event) => setConfirmation(event.target.value)} disabled={busy} required />
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => setAction(null)}>Cancel</Button>
          <Button loading={busy} type="submit" disabled={confirmation !== trip.name}>Delete permanently</Button>
        </div>
      </form>
    </Card>
  )
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setAction('edit')}>Edit trip</Button>
      <Button variant="ghost" onClick={() => {
        setConfirmation('')
        setError('')
        setAction('delete')
      }}>Delete trip</Button>
    </div>
  )
}
