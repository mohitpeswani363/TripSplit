import { cn } from '@/lib/cn'
import { TRIP_PHASE_LABELS, type TripPhase } from '../lib/tripDates'

const PHASE_STYLES: Record<TripPhase, { badge: string; dot: string }> = {
  upcoming: { badge: 'border-pulse-400/30 bg-pulse-600/10 text-pulse-200', dot: 'bg-pulse-200' },
  ongoing: { badge: 'border-ember-500/35 bg-ember-500/10 text-ember-300', dot: 'bg-ember-500 animate-pulse' },
  past: { badge: 'border-white/10 bg-white/[0.03] text-ink-300', dot: 'bg-ink-400' },
  undated: { badge: 'border-white/10 bg-white/[0.03] text-ink-400', dot: 'bg-ink-500' },
  archived: { badge: 'border-white/10 bg-white/[0.03] text-ink-400', dot: 'bg-ink-500' },
}

/** Trip status pill: Upcoming, Ongoing, Completed… (text label, never colour alone). */
export function TripStatusBadge({ phase, className }: { phase: TripPhase; className?: string }) {
  const styles = PHASE_STYLES[phase]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-[0.16em]',
        styles.badge,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full motion-reduce:animate-none', styles.dot)} aria-hidden />
      {TRIP_PHASE_LABELS[phase]}
    </span>
  )
}
