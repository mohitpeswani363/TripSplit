import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

export function MobileHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/[0.06] bg-void-950/80 px-5 backdrop-blur-md sm:px-8 lg:hidden">
      <Link to="/app" aria-label="TripSplit dashboard">
        <Logo />
      </Link>
      <button
        type="button"
        onClick={onOpenMenu}
        className="flex size-10 items-center justify-center rounded-lg border border-white/10 text-ink-100 hover:bg-white/[0.06]"
        aria-label="Open navigation menu"
      >
        <Menu className="size-5" aria-hidden />
      </button>
    </header>
  )
}
