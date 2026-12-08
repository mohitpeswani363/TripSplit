import { CalendarDays, Compass, Ticket, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Eyebrow, PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useAsyncData } from '@/hooks/useAsyncData'
import { joinTripWithCode, previewInvite, type InvitePreview } from '../api/invitesApi'
import { BackLink } from '../components/BackLink'
import { JoinWithCodeForm } from '../components/JoinWithCodeForm'
import { TripRoute } from '../components/TripRoute'
import { formatInviteCode, inviteCodeSchema } from '../lib/inviteCode'
import { formatTripDates } from '../lib/tripDates'
import { toTripErrorMessage } from '../lib/tripErrors'

/** /join/:code (from an invitation link) and /app/join (type a code). */
export function JoinTripPage() {
  const { code: rawCode } = useParams()

  if (rawCode === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-8">
        <BackLink to="/app/trips">All trips</BackLink>
        <PageHeader
          eyebrow="Join a trip"
          title="Got an invitation?"
          description="Enter the code a trip admin shared with you, or simply open their invitation link."
        />
        <Card className="p-6 sm:p-8">
          <JoinWithCodeForm />
        </Card>
      </div>
    )
  }

  const parsed = inviteCodeSchema.safeParse(rawCode)
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {parsed.success ? <InviteView code={parsed.data} /> : <InvalidInvite code={rawCode} />}
    </div>
  )
}

function InviteView({ code }: { code: string }) {
  const { user } = useAuth()
  const preview = useAsyncData(user ? `${user.id}:${code}` : null, () => previewInvite(code))

  if (preview.status === 'loading') {
    return (
      <Card className="h-80 animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading invitation" />
    )
  }
  if (preview.status === 'error') {
    return (
      <Alert
        tone="error"
        title="We couldn’t open this invitation"
        action={
          <Button variant="secondary" size="sm" onClick={preview.reload}>
            Try again
          </Button>
        }
      >
        {toTripErrorMessage(preview.error)}
      </Alert>
    )
  }
  if (!preview.data) return <InvalidInvite code={code} />
  return <InviteCard code={code} trip={preview.data} />
}

function InviteCard({ code, trip }: { code: string; trip: InvitePreview }) {
  const navigate = useNavigate()
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleJoin() {
    setJoining(true)
    setError(null)
    try {
      const tripId = await joinTripWithCode(code)
      navigate(`/app/trips/${tripId}`, { replace: true, state: { joined: true } })
    } catch (caught) {
      setError(toTripErrorMessage(caught))
      setJoining(false)
    }
  }

  const members = `${trip.memberCount} ${trip.memberCount === 1 ? 'member' : 'members'}`

  return (
    <section
      aria-labelledby="invite-heading"
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-void-900 px-6 py-9 shadow-panel sm:px-10 sm:py-11"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_100%_0%,rgb(49_91_255/0.2),transparent_70%),radial-gradient(50%_60%_at_0%_100%,rgb(245_166_65/0.08),transparent_70%)]"
        aria-hidden
      />
      <div className="relative">
        <Eyebrow>{trip.isMember ? 'Already on board' : 'You’re invited'}</Eyebrow>
        <h1 id="invite-heading" className="mt-5 break-words font-display text-4xl leading-[1.05] text-ink-50 sm:text-5xl">
          {trip.name}
        </h1>

        <TripRoute size="lg" origin={trip.origin} destination={trip.destination} className="mt-8" />

        <dl className="mt-8 grid gap-3 border-t border-white/[0.06] pt-6 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-2 text-ink-300">
            <dt className="sr-only">Dates</dt>
            <CalendarDays className="size-4 text-ink-400" aria-hidden />
            <dd className="tabular">{formatTripDates(trip.startDate, trip.endDate)}</dd>
          </div>
          <div className="flex items-center gap-2 text-ink-300">
            <dt className="sr-only">Members</dt>
            <Users className="size-4 text-ink-400" aria-hidden />
            <dd className="tabular">{members}</dd>
          </div>
          <div className="flex items-center gap-2 text-ink-300">
            <dt className="sr-only">Invitation code</dt>
            <Ticket className="size-4 text-ink-400" aria-hidden />
            <dd className="tabular font-mono text-ember-300">{formatInviteCode(code)}</dd>
          </div>
        </dl>

        {error && (
          <Alert tone="error" title="You couldn’t join this trip" className="mt-6">
            {error}
          </Alert>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {trip.isMember ? (
            <ButtonLink to={`/app/trips/${trip.tripId}`} variant="primary" size="lg">
              Open trip
            </ButtonLink>
          ) : (
            <>
              <Button variant="primary" size="lg" loading={joining} onClick={handleJoin}>
                {joining ? 'Joining…' : 'Join trip'}
              </Button>
              <ButtonLink to="/app" variant="ghost" size="lg">
                Not now
              </ButtonLink>
            </>
          )}
        </div>
        {!trip.isMember && (
          <p className="mt-5 text-xs leading-relaxed text-ink-400">
            You’ll join as a member: you can see the trip, its members and shared expenses. Admins manage invitations
            and members.
          </p>
        )}
      </div>
    </section>
  )
}

/** Same message for a malformed, unknown, reset or archived code: nothing about the trip is revealed. */
function InvalidInvite({ code }: { code: string }) {
  return (
    <>
      <Card>
        <EmptyState
          icon={Compass}
          title="This invitation isn’t valid"
          description="The link may be mistyped, or the trip admin may have reset it. Ask them for a new link, or enter the code below."
        />
      </Card>
      <Card className="p-6 sm:p-8">
        <JoinWithCodeForm initialCode={code.length <= 20 ? code : ''} />
      </Card>
    </>
  )
}
