import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Reveal } from './Reveal'

type SectionHeadingProps = {
  index: string
  label: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  id?: string
  className?: string
}

/** Numbered chapter heading used by every landing section ("03 — Journey planner"). */
export function SectionHeading({ index, label, title, description, align = 'left', id, className }: SectionHeadingProps) {
  const centered = align === 'center'
  return (
    <Reveal className={cn(centered && 'mx-auto text-center', 'max-w-2xl', className)}>
      <p
        className={cn(
          'flex items-center gap-3 font-mono text-[0.7rem] tracking-[0.22em] text-pulse-200 uppercase',
          centered && 'justify-center',
        )}
      >
        <span className="text-ink-500">{index}</span>
        <span className="h-px w-8 bg-pulse-400/50" aria-hidden />
        {label}
      </p>
      <h2 id={id} className="mt-5 font-display text-[2.6rem] leading-[1.02] tracking-tight text-ink-50 sm:text-6xl">
        {title}
      </h2>
      {description && (
        <p className={cn('mt-5 text-base leading-relaxed text-ink-300 sm:text-lg', centered && 'mx-auto max-w-xl')}>
          {description}
        </p>
      )}
    </Reveal>
  )
}
