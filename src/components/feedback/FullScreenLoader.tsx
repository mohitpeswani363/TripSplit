import { LogoMark } from '@/components/ui/Logo'
import { Spinner } from '@/components/ui/Spinner'

export function FullScreenLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-void-950">
      <LogoMark className="size-12 animate-breathe" />
      <p className="flex items-center gap-2 font-mono text-xs tracking-wide text-ink-300">
        <Spinner className="text-pulse-200" />
        {label}
      </p>
    </div>
  )
}
