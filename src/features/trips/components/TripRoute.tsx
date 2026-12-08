import { Plane } from 'lucide-react'
import { cn } from '@/lib/cn'

type TripRouteProps = {
  origin: string | null
  destination: string | null
  /** sm: one line for cards. lg: large "From → To" panel. */
  size?: 'sm' | 'lg'
  className?: string
}

function Place({ name, fallback }: { name: string | null; fallback: string }) {
  return name ? <>{name}</> : <span className="text-ink-500">{fallback}</span>
}

/** Origin → destination with a dashed flight path. Text stays readable to screen readers ("Mumbai to Goa"). */
export function TripRoute({ origin, destination, size = 'sm', className }: TripRouteProps) {
  if (size === 'sm') {
    return (
      <p className={cn('flex min-w-0 items-center gap-3 text-sm text-ink-200', className)}>
        <span className="min-w-0 truncate">
          <Place name={origin} fallback="Origin not set" />
        </span>
        <FlightPath compact />
        <span className="min-w-0 truncate">
          <Place name={destination} fallback="Destination not set" />
        </span>
      </p>
    )
  }

  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_minmax(3.5rem,0.9fr)_minmax(0,1fr)] items-end gap-3 sm:gap-5',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink-400">From</p>
        <p className="mt-1.5 truncate font-display text-2xl text-ink-50 sm:text-3xl">
          <Place name={origin} fallback="Origin" />
        </p>
      </div>
      <div className="pb-3 sm:pb-3.5">
        <FlightPath />
      </div>
      <div className="min-w-0 text-right">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-ink-400">To</p>
        <p className="mt-1.5 truncate font-display text-2xl text-ink-50 sm:text-3xl">
          <Place name={destination} fallback="Destination" />
        </p>
      </div>
    </div>
  )
}

function FlightPath({ compact = false }: { compact?: boolean }) {
  return (
    <span className={cn('relative flex flex-1 items-center', compact ? 'min-w-10' : 'w-full')}>
      <span className="sr-only"> to </span>
      <span className="size-1.5 shrink-0 rounded-full bg-pulse-200" aria-hidden />
      <span className="h-px flex-1 border-t border-dashed border-pulse-400/45" aria-hidden />
      <span className="size-1.5 shrink-0 rounded-full bg-ember-500" aria-hidden />
      <span
        className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-void-900 px-1"
        aria-hidden
      >
        <Plane className={cn('rotate-45 text-pulse-200', compact ? 'size-3.5' : 'size-4')} strokeWidth={1.8} />
      </span>
    </span>
  )
}
