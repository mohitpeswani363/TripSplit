import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Spinner } from '@/components/ui/Spinner'
import { useAuth } from '../hooks/useAuth'
import { toAuthErrorMessage } from '../lib/authErrors'
import { getDisplayName, getInitials } from '../lib/displayName'

/** Signed-in user summary with a log-out button, shown at the bottom of the sidebar. */
export function AccountCard() {
  const { user, profile, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) return null
  const name = getDisplayName(user, profile)

  async function handleSignOut() {
    setSigningOut(true)
    setError(null)
    try {
      await signOut()
      // ProtectedRoute redirects to /login once the session is cleared.
    } catch (signOutError) {
      setError(toAuthErrorMessage(signOutError))
      setSigningOut(false)
    }
  }

  return (
    <div className="relative m-4 rounded-xl border border-white/[0.08] bg-void-800/70 p-3">
      <div className="flex items-center gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-pulse-400 to-iris-500 text-sm font-semibold text-ink-50"
          aria-hidden
        >
          {getInitials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink-50">{name}</p>
          <p className="truncate text-xs text-ink-400">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-white/[0.06] hover:text-ink-50 disabled:opacity-60"
          aria-label="Log out"
          title="Log out"
        >
          {signingOut ? <Spinner /> : <LogOut className="size-[18px]" aria-hidden />}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-ember-300">
          {error}
        </p>
      )}
    </div>
  )
}
