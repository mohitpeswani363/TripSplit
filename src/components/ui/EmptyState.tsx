import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center sm:py-16', className)}>
      <div className="relative mb-7 flex size-20 items-center justify-center">
        {/* Orbit ring motif */}
        <span className="absolute inset-0 rounded-full border border-dashed border-pulse-400/25" aria-hidden />
        <span className="absolute inset-3 rounded-full bg-pulse-600/10 blur-md" aria-hidden />
        <span className="absolute right-1 top-2 size-1.5 rounded-full bg-ember-500" aria-hidden />
        <span className="relative flex size-12 items-center justify-center rounded-full border border-white/10 bg-void-800">
          <Icon className="size-5 text-pulse-200" strokeWidth={1.6} aria-hidden />
        </span>
      </div>
      <h3 className="font-display text-2xl text-ink-50">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-300">{description}</p>
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}
