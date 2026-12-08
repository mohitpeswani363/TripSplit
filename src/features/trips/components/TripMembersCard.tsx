import { LogOut, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { getInitials } from '@/features/auth/lib/displayName'
import { cn } from '@/lib/cn'
import { leaveTrip, removeMember, setMemberRole } from '../api/invitesApi'
import { formatTimestampDate } from '../lib/tripDates'
import { toTripErrorMessage } from '../lib/tripErrors'
import type { TripMemberView } from '../types'
import { DetailSection } from './DetailSection'
import { TripInvitePanel } from './TripInvitePanel'

type TripMembersCardProps = {
  tripId: string
  tripName: string
  members: TripMemberView[]
  currentUserId: string
  /** Reload the trip after a membership change. */
  onChanged: () => void
}

/** Latest past membership of each person who is not currently a member. */
function formerMembers(members: TripMemberView[]): TripMemberView[] {
  const activeUsers = new Set(members.filter((member) => !member.leftAt).map((member) => member.userId))
  const latest = new Map<string, TripMemberView>()
  for (const member of members) {
    if (!member.leftAt || activeUsers.has(member.userId)) continue
    const seen = latest.get(member.userId)
    if (!seen || (seen.leftAt ?? '') < member.leftAt) latest.set(member.userId, member)
  }
  return [...latest.values()]
}

export function TripMembersCard({ tripId, tripName, members, currentUserId, onChanged }: TripMembersCardProps) {
  const navigate = useNavigate()
  const active = members.filter((member) => !member.leftAt)
  const former = formerMembers(members)
  const me = active.find((member) => member.userId === currentUserId)
  const isAdmin = me?.role === 'admin'

  const [pending, setPending] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(key: string, action: () => Promise<void>, after: () => void = onChanged) {
    setPending(key)
    setError(null)
    try {
      await action()
      setConfirming(null)
      after()
    } catch (caught) {
      setError(toTripErrorMessage(caught))
    } finally {
      setPending(null)
    }
  }

  return (
    <DetailSection title="Members" icon={Users} meta={`${active.length} active`}>
      <div className="space-y-5">
        {isAdmin ? (
          <TripInvitePanel tripId={tripId} tripName={tripName} />
        ) : (
          <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-xs leading-relaxed text-ink-400">
            Only trip admins can invite people. Ask an admin for the invitation link.
          </p>
        )}

        {error && <Alert tone="error">{error}</Alert>}

        <ul className="space-y-4">
          {active.map((member) => {
            const isYou = member.userId === currentUserId
            const canManage = isAdmin && !isYou
            const removeKey = `remove:${member.membershipId}`
            return (
              <li key={member.membershipId}>
                <MemberRow member={member} isYou={isYou} />
                {canManage && (
                  <div className="mt-2 flex flex-wrap gap-2 pl-12">
                    {confirming === removeKey ? (
                      <>
                        <span className="w-full text-xs text-ink-300">
                          Remove {member.displayName}? Their expense history stays.
                        </span>
                        <Button variant="ghost" size="sm" onClick={() => setConfirming(null)}>
                          Cancel
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={pending === removeKey}
                          onClick={() => run(removeKey, () => removeMember(member.membershipId))}
                        >
                          Remove
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs"
                          loading={pending === `role:${member.membershipId}`}
                          onClick={() =>
                            run(`role:${member.membershipId}`, () =>
                              setMemberRole(member.membershipId, member.role === 'admin' ? 'member' : 'admin'),
                            )
                          }
                        >
                          {member.role === 'admin' ? 'Make member' : 'Make admin'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs text-red-300 hover:text-red-200"
                          onClick={() => setConfirming(removeKey)}
                        >
                          Remove
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {former.length > 0 && (
          <div className="border-t border-white/[0.06] pt-4">
            <p className="mb-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink-400">Former members</p>
            <ul className="space-y-3">
              {former.map((member) => (
                <li key={member.membershipId}>
                  <MemberRow member={member} isYou={member.userId === currentUserId} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {me && (
          <div className="border-t border-white/[0.06] pt-4">
            {confirming === 'leave' ? (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-ink-300">
                  Leave this trip? You’ll lose access until someone invites you again. Your expense history stays.
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setConfirming(null)}>
                    Cancel
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={pending === 'leave'}
                    onClick={() =>
                      run(
                        'leave',
                        () => leaveTrip(me.membershipId),
                        () => navigate('/app/trips', { replace: true }),
                      )
                    }
                  >
                    Leave trip
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming('leave')}
                className="inline-flex items-center gap-1.5 text-xs text-ink-400 transition-colors hover:text-red-300"
              >
                <LogOut className="size-3.5" aria-hidden />
                Leave trip
              </button>
            )}
          </div>
        )}
      </div>
    </DetailSection>
  )
}

function MemberRow({ member, isYou }: { member: TripMemberView; isYou: boolean }) {
  const inactive = Boolean(member.leftAt)
  return (
    <div className={cn('flex items-center gap-3', inactive && 'opacity-60')}>
      {member.avatarUrl ? (
        <img src={member.avatarUrl} alt="" className="size-9 shrink-0 rounded-full border border-white/10 object-cover" />
      ) : (
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-void-800 font-mono text-xs text-pulse-200"
          aria-hidden
        >
          {getInitials(member.displayName)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-50">
          {member.displayName}
          {isYou && <span className="ml-1.5 text-ink-400">(you)</span>}
        </p>
        <p className="text-xs text-ink-400">
          <span className={inactive ? 'text-ink-400' : 'text-emerald-300'}>{inactive ? 'Inactive' : 'Active'}</span>
          {' · '}
          {inactive && member.leftAt
            ? `Left ${formatTimestampDate(member.leftAt)}`
            : `Joined ${formatTimestampDate(member.joinedAt)}`}
        </p>
      </div>
      <span
        className={cn(
          'rounded-full border px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.14em]',
          member.role === 'admin'
            ? 'border-ember-500/30 bg-ember-500/10 text-ember-300'
            : 'border-white/10 bg-white/[0.03] text-ink-300',
        )}
      >
        {member.role === 'admin' ? 'Admin' : 'Member'}
      </span>
    </div>
  )
}
