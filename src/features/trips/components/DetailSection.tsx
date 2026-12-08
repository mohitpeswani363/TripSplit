import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'

type DetailSectionProps = {
  title: string
  icon: LucideIcon
  /** Small text on the right of the heading, e.g. a count. */
  meta?: ReactNode
  children: ReactNode
  className?: string
}

/** A titled card on the trip page. */
export function DetailSection({ title, icon: Icon, meta, children, className }: DetailSectionProps) {
  const headingId = useId()
  return (
    <Card className={cn('p-6', className)}>
      <section aria-labelledby={headingId}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id={headingId} className="flex items-center gap-2.5 text-[0.95rem] font-semibold text-ink-50">
            <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-void-800">
              <Icon className="size-4 text-pulse-200" strokeWidth={1.8} aria-hidden />
            </span>
            {title}
          </h2>
          {meta && <div className="font-mono text-xs text-ink-400">{meta}</div>}
        </div>
        {children}
      </section>
    </Card>
  )
}
