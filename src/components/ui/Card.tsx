import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Dark surface with a hairline border. The base panel for all app content. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-white/[0.08] bg-void-900/80 shadow-panel backdrop-blur-sm', className)}
      {...props}
    />
  )
}
