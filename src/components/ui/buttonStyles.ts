import { cn } from '@/lib/cn'

/**
 * primary   — ember, the single most important action on a screen
 * secondary — hairline outline, for supporting actions
 * ghost     — text-only, for low-emphasis actions
 * glow      — electric-blue outline, for exploratory actions on dark heroes
 */
type Variant = 'primary' | 'secondary' | 'ghost' | 'glow'
type Size = 'sm' | 'md' | 'lg'

export type ButtonStyleProps = {
  variant?: Variant
  size?: Size
}

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium tracking-[-0.005em] transition-[background-color,border-color,color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-50'

const variants: Record<Variant, string> = {
  primary: 'bg-ember-500 text-void-950 shadow-ember hover:bg-ember-300',
  secondary: 'border border-white/12 bg-white/[0.03] text-ink-50 hover:border-white/25 hover:bg-white/[0.06]',
  ghost: 'text-ink-300 hover:bg-white/[0.05] hover:text-ink-50',
  glow: 'border border-pulse-400/40 bg-pulse-600/10 text-ink-50 hover:border-pulse-200/60 hover:bg-pulse-600/20 hover:shadow-pulse',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[0.95rem]',
}

/** Button styles for elements that can't use <Button>/<ButtonLink>, e.g. in-page anchor links. */
export function buttonClasses({ variant = 'primary', size = 'md' }: ButtonStyleProps, className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}
