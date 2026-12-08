import { cn } from '@/lib/cn'

/** Marks the map explorer's destinations and routes as an illustrative preview, never a real trip. */
export function PreviewBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-white/12 bg-void-950/60 px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.18em] text-ink-300 uppercase',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-pulse-200" aria-hidden />
      Illustrative preview
    </span>
  )
}
