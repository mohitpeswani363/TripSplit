import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { primaryNav, secondaryNav, type NavItem } from '@/config/navigation'
import { cn } from '@/lib/cn'

type SidebarProps = {
  className?: string
  /** Called after a nav link is clicked (the mobile drawer uses it to close itself). */
  onNavigate?: () => void
  /** Optional element shown next to the logo, e.g. a close button. */
  headerAction?: ReactNode
  /** Optional content pinned to the bottom, e.g. the signed-in account card. */
  footer?: ReactNode
}

export function Sidebar({ className, onNavigate, headerAction, footer }: SidebarProps) {
  return (
    <aside className={cn('flex-col border-white/[0.06] bg-void-900 text-ink-50 lg:border-r', className)}>
      {/* Faint blue light from the top corner for depth */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(70%_60%_at_15%_0%,rgb(49_91_255/0.14),transparent)]"
        aria-hidden
      />

      <div className="relative flex h-20 items-center justify-between px-6">
        <Logo />
        {headerAction}
      </div>

      <nav aria-label="Main" className="relative flex flex-1 flex-col gap-8 overflow-y-auto px-4 py-4">
        <NavSection label="Workspace" items={primaryNav} onNavigate={onNavigate} />
        <NavSection label="Account" items={secondaryNav} onNavigate={onNavigate} />
      </nav>

      {footer}
    </aside>
  )
}

function NavSection({ label, items, onNavigate }: { label: string; items: NavItem[]; onNavigate?: () => void }) {
  return (
    <div>
      <p className="px-3 font-mono text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">{label}</p>
      <ul className="mt-3 space-y-1">
        {items.map(({ label: itemLabel, to, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-white/[0.06] text-ink-50' : 'text-ink-300 hover:bg-white/[0.04] hover:text-ink-50',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-ember-500 shadow-ember transition-opacity',
                      isActive ? 'opacity-100' : 'opacity-0',
                    )}
                    aria-hidden
                  />
                  <Icon
                    className={cn('size-[18px]', isActive ? 'text-ember-300' : 'text-ink-500 group-hover:text-ink-300')}
                    strokeWidth={1.85}
                    aria-hidden
                  />
                  {itemLabel}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
