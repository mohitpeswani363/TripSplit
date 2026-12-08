import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tone = 'error' | 'success' | 'info' | 'warning'

const toneStyles: Record<Tone, { box: string; icon: string; Icon: LucideIcon }> = {
  error: { box: 'border-red-400/30 bg-red-500/10 text-red-100', icon: 'text-red-300', Icon: CircleAlert },
  success: { box: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100', icon: 'text-emerald-300', Icon: CircleCheck },
  info: { box: 'border-pulse-400/25 bg-pulse-600/10 text-ink-100', icon: 'text-pulse-200', Icon: Info },
  warning: { box: 'border-ember-500/30 bg-ember-500/10 text-ink-50', icon: 'text-ember-300', Icon: TriangleAlert },
}

type AlertProps = {
  tone?: Tone
  title?: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}

export function Alert({ tone = 'info', title, children, action, className }: AlertProps) {
  const { box, icon, Icon } = toneStyles[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-lg border px-4 py-3 text-sm', box, className)}
    >
      <Icon className={cn('mt-0.5 size-[18px] shrink-0', icon)} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn('leading-relaxed', title && 'mt-0.5 opacity-85')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}
