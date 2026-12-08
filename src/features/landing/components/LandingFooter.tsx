import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

export function LandingFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="font-mono text-[0.7rem] text-ink-500">Built for the GDG IIT Patna hackathon · Amounts shown on this page are an example trip.</p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 text-sm text-ink-300">
          <a href="#how-it-works" className="hover:text-ink-50">
            How it works
          </a>
          <Link to="/login" className="hover:text-ink-50">
            Log in
          </Link>
          <Link to="/signup" className="hover:text-ink-50">
            Sign up
          </Link>
        </nav>
      </div>
    </footer>
  )
}
