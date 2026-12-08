import { RotateCw } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { useAuth } from '../hooks/useAuth'

/** Honest banner when the signed-in user's profile can't be loaded (e.g. migration not applied). */
export function ProfileNotice() {
  const { profileStatus, profileError, reloadProfile } = useAuth()
  if (profileStatus !== 'error' && profileStatus !== 'missing') return null

  return (
    <Alert
      tone="warning"
      title="We couldn’t load your profile"
      className="mb-8"
      action={
        <Button variant="secondary" size="sm" onClick={reloadProfile}>
          <RotateCw className="size-3.5" aria-hidden />
          Retry
        </Button>
      }
    >
      {profileError}
    </Alert>
  )
}
