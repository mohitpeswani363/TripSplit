import { Activity } from 'lucide-react'
import { describeActivity, type ActivityRow } from '../lib/tripActivity'
import { DetailSection } from './DetailSection'

const timeFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

type TripActivityCardProps = {
  activity: ActivityRow[]
  names: Record<string, string>
  currentUserId: string
}

/** Recent events from public.activity_logs (written by database triggers, never invented by the UI). */
export function TripActivityCard({ activity, names, currentUserId }: TripActivityCardProps) {
  const nameOf = (userId: string | null | undefined) => {
    if (!userId) return 'Someone'
    if (userId === currentUserId) return 'You'
    return names[userId] ?? 'A former member'
  }

  return (
    <DetailSection title="Activity" icon={Activity}>
      {activity.length === 0 ? (
        <p className="text-sm leading-relaxed text-ink-400">No activity recorded yet.</p>
      ) : (
        <ol className="space-y-4">
          {activity.map((row, index) => (
            <li key={row.id} className="relative flex gap-3">
              {index < activity.length - 1 && (
                <span className="absolute left-[0.3125rem] top-4 h-[calc(100%+0.25rem)] w-px bg-white/10" aria-hidden />
              )}
              <span
                className={
                  index === 0
                    ? 'mt-1.5 size-2.5 shrink-0 rounded-full bg-ember-500 shadow-ember'
                    : 'mt-1.5 size-2.5 shrink-0 rounded-full border border-pulse-400/50 bg-void-800'
                }
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-sm text-ink-100">{describeActivity(row, nameOf)}</p>
                <time dateTime={row.created_at} className="tabular text-xs text-ink-400">
                  {timeFormat.format(new Date(row.created_at))}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </DetailSection>
  )
}
