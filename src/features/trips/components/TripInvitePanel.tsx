import { Check, Copy, MessageCircle, RefreshCw, UserPlus } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { getTripInviteCode } from '../api/invitesApi'
import { formatInviteCode, inviteLink, whatsAppShareUrl } from '../lib/inviteCode'
import { toTripErrorMessage } from '../lib/tripErrors'

type InviteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; code: string }
  /** code: the last working code, still shown if a reset failed. */
  | { status: 'error'; message: string; code?: string }

/** Admin-only: the trip's invitation link and code, with copy and WhatsApp sharing. */
export function TripInvitePanel({ tripId, tripName }: { tripId: string; tripName: string }) {
  const linkInputId = useId()
  const [state, setState] = useState<InviteState>({ status: 'idle' })
  const [copied, setCopied] = useState<'link' | 'code' | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  // Hide the "Copied" confirmation again after a moment.
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 2200)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function loadCode(reset: boolean) {
    const previous = state.status === 'ready' ? state.code : undefined
    setState({ status: 'loading' })
    setConfirmReset(false)
    try {
      setState({ status: 'ready', code: await getTripInviteCode(tripId, reset) })
    } catch (error) {
      setState({ status: 'error', message: toTripErrorMessage(error), code: previous })
    }
  }

  async function copy(text: string, what: 'link' | 'code') {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
    } catch {
      // Clipboard blocked (e.g. permissions): select the link so the user can copy it themselves.
      const input = document.getElementById(linkInputId)
      if (input instanceof HTMLInputElement) input.select()
    }
  }

  if (state.status === 'idle' || state.status === 'loading') {
    return (
      <div className="rounded-lg border border-dashed border-pulse-400/30 bg-pulse-600/[0.06] p-4">
        <p className="text-sm text-ink-200">Invite friends with a link or a code. They join as members.</p>
        <Button
          variant="glow"
          size="sm"
          className="mt-3"
          loading={state.status === 'loading'}
          onClick={() => loadCode(false)}
        >
          <UserPlus className="size-4" aria-hidden />
          Invite friends
        </Button>
      </div>
    )
  }

  if (state.status === 'error' && !state.code) {
    return (
      <Alert
        tone="error"
        title="Couldn’t get the invitation"
        action={
          <Button variant="secondary" size="sm" onClick={() => loadCode(false)}>
            Retry
          </Button>
        }
      >
        {state.message}
      </Alert>
    )
  }

  const code = state.code ?? ''
  const link = inviteLink(code)

  return (
    <div className="space-y-4 rounded-lg border border-pulse-400/25 bg-void-800/60 p-4">
      <div>
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink-400">Invitation code</p>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="tabular font-mono text-xl tracking-[0.12em] text-ember-300">{formatInviteCode(code)}</p>
          <Button variant="ghost" size="sm" onClick={() => copy(code, 'code')} aria-label="Copy invitation code">
            {copied === 'code' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          </Button>
        </div>
      </div>

      <div>
        <label htmlFor={linkInputId} className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink-400">
          Invitation link
        </label>
        <input
          id={linkInputId}
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
          className="mt-1.5 h-10 w-full truncate rounded-md border border-white/10 bg-void-900 px-3 font-mono text-xs text-ink-200 focus:border-pulse-400/60 focus:outline-none"
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" size="sm" onClick={() => copy(link, 'link')}>
          {copied === 'link' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied === 'link' ? 'Copied' : 'Copy link'}
        </Button>
        <a
          href={whatsAppShareUrl(tripName, link)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        >
          <MessageCircle className="size-4 text-emerald-300" aria-hidden />
          WhatsApp
        </a>
      </div>

      <p className="sr-only" aria-live="polite">
        {copied === 'link' ? 'Invitation link copied' : copied === 'code' ? 'Invitation code copied' : ''}
      </p>

      {state.status === 'error' && <Alert tone="error">{state.message}</Alert>}

      <div className="border-t border-white/[0.06] pt-3">
        {confirmReset ? (
          <div className="space-y-2">
            <p className="text-xs leading-relaxed text-ink-300">
              Reset the invitation? The current link and code stop working immediately.
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                Cancel
              </Button>
              <Button variant="secondary" size="sm" onClick={() => loadCode(true)}>
                Reset link
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs text-ink-400 transition-colors hover:text-ink-100"
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Reset link
          </button>
        )}
      </div>
    </div>
  )
}
