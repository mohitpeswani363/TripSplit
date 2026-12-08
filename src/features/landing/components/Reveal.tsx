import type { CSSProperties, ElementType, ReactNode } from 'react'
import { useInView } from '@/hooks/useInView'
import { cn } from '@/lib/cn'

type RevealProps = {
  children: ReactNode
  className?: string
  /** Delay in milliseconds, for staggering siblings. */
  delay?: number
  as?: ElementType
}

/**
 * Fades and lifts its content in the first time it scrolls into view.
 * Pure CSS transition (see `.reveal` in index.css); switched off for prefers-reduced-motion.
 */
export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: RevealProps) {
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.15, rootMargin: '0px 0px -8% 0px', once: true })
  return (
    <Tag
      ref={ref}
      className={cn('reveal', className)}
      data-visible={inView}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  )
}
