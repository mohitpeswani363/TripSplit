import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { TextField } from '@/components/ui/TextField'
import type { Profile } from '@/types/database'
import { updateDisplayName } from '../api/authService'
import { useAuth } from '../hooks/useAuth'
import { toDataErrorMessage } from '../lib/authErrors'

export function SettingsPage() {
  const { user, profile, profileStatus, reloadProfile } = useAuth()
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      {profile ? <ProfileForm key={profile.id} profile={profile} onSaved={reloadProfile} />
        : profileStatus === 'loading' && <p role="status">Loading profile…</p>}
      <Card className="max-w-2xl space-y-3 p-6">
        <h2 className="font-display text-2xl">Account details</h2>
        <dl className="space-y-3 text-sm">
          <div><dt className="text-ink-400">Signed in as</dt><dd>{user?.email}</dd></div>
          <div><dt className="text-ink-400">Trip currency</dt><dd>Indian rupee (INR)</dd></div>
        </dl>
      </Card>
    </div>
  )
}

function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [name, setName] = useState(profile.display_name)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ success: boolean; text: string }>()
  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy || !name.trim()) return
    setBusy(true)
    setMessage(undefined)
    try {
      await updateDisplayName(profile.id, name.trim())
      setName(name.trim())
      setMessage({ success: true, text: 'Your display name is saved.' })
      onSaved()
    } catch (error) {
      setMessage({ success: false, text: toDataErrorMessage(error) })
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="max-w-2xl p-6">
      <form className="space-y-4" onSubmit={save}>
        <TextField label="Display name" hint="Trip members see this name on expenses and payments."
          value={name} onChange={(event) => { setName(event.target.value); setMessage(undefined) }}
          maxLength={80} required disabled={busy} />
        {message && <Alert tone={message.success ? 'success' : 'error'}>{message.text}</Alert>}
        <Button type="submit" loading={busy} disabled={!name.trim() || name.trim() === profile.display_name}>Save name</Button>
      </form>
    </Card>
  )
}
