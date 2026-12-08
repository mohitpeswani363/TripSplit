import { cn } from '@/lib/cn'

/** Globe-and-jet emblem paired with the live TripSplit wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/tripsplit-orbit.png" alt="" width={192} height={140} className={cn('size-8 object-contain', className)} />
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[1.05rem] font-semibold tracking-[-0.01em] text-ink-50">
        Trip<span className="text-ink-300">Split</span>
      </span>
    </span>
  )
}
