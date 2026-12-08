import { cn } from '@/lib/cn'

/** Orbit mark: a destination dot travelling on a tilted ring around a glowing core. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <defs>
        <radialGradient id="ts-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#82C4FF" />
          <stop offset="60%" stopColor="#315BFF" />
          <stop offset="100%" stopColor="#315BFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="7" fill="url(#ts-core)" />
      <ellipse
        cx="16"
        cy="16"
        rx="13.5"
        ry="6"
        fill="none"
        stroke="#82C4FF"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        transform="rotate(-28 16 16)"
      />
      <circle cx="27.2" cy="10.4" r="2.4" fill="#F5A641" />
    </svg>
  )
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
