import type { ReactNode } from 'react'

type PageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="mt-3 font-display text-4xl tracking-tight text-ink-50 sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-ink-300">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-3">{actions}</div>}
    </header>
  )
}

/** Small mono label with a leading tick, used above headings across the app and site. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 font-mono text-[0.7rem] uppercase tracking-[0.22em] text-pulse-200">
      <span className="h-px w-6 bg-pulse-400/60" aria-hidden />
      {children}
    </p>
  )
}
