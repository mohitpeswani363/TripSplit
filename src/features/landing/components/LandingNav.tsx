import { ArrowRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { cn } from '@/lib/cn'

const links = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Planner', href: '#planner' },
  { label: 'Settle up', href: '#settle' },
  { label: 'Insights', href: '#insights' },
]

/** Transparent top bar that gains a backdrop once the page scrolls. Auth-aware actions. */
export function LandingNav() {
  const { status } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const actions =
    status === 'loading' ? (
      <span className="h-9 w-40" aria-hidden />
    ) : status === 'authenticated' ? (
      <ButtonLink to="/app" variant="primary" size="sm">
        Open app
        <ArrowRight className="size-4" aria-hidden />
      </ButtonLink>
    ) : (
      <>
        <ButtonLink to="/login" variant="ghost" size="sm">
          Log in
        </ButtonLink>
        <ButtonLink to="/signup" variant="primary" size="sm">
          Get started
        </ButtonLink>
      </>
    )

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color] duration-300',
        scrolled || menuOpen ? 'border-white/[0.06] bg-void-950/80 backdrop-blur-md' : 'border-transparent',
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8 lg:h-20">
        <Link to="/" aria-label="TripSplit home" onClick={() => setMenuOpen(false)}>
          <Logo />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="rounded-md px-3 py-2 text-sm text-ink-300 transition-colors hover:text-ink-50"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">{actions}</div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex size-10 items-center justify-center rounded-lg border border-white/10 text-ink-100 hover:bg-white/[0.06] md:hidden"
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </nav>

      {menuOpen && (
        <div id="landing-mobile-menu" className="border-t border-white/[0.06] px-5 pt-3 pb-6 md:hidden">
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block border-b border-white/[0.05] py-3.5 font-display text-2xl text-ink-100"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex gap-3 [&>*]:flex-1">{actions}</div>
        </div>
      )}
    </header>
  )
}
