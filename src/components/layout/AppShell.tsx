import { Suspense, useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AccountCard } from '@/features/auth/components/AccountCard'
import { ProfileNotice } from '@/features/auth/components/ProfileNotice'
import { Spinner } from '@/components/ui/Spinner'
import { MobileHeader } from './MobileHeader'
import { MobileNavDrawer } from './MobileNavDrawer'
import { Sidebar } from './Sidebar'

/**
 * The persistent app frame: fixed sidebar on desktop (lg+),
 * top bar + slide-in drawer on mobile. Pages render in <Outlet />.
 */
export function AppShell() {
  const [isMobileNavOpen, setMobileNavOpen] = useState(false)
  const openMobileNav = useCallback(() => setMobileNavOpen(true), [])
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])

  return (
    <div className="relative min-h-dvh">
      {/* Quiet, static ambient light. The animated globe is reserved for hero panels. */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(60%_45%_at_70%_-10%,rgb(49_91_255/0.12),transparent_70%),radial-gradient(40%_35%_at_0%_100%,rgb(121_85_244/0.06),transparent_70%)]"
        aria-hidden
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-void-800 focus:px-4 focus:py-2 focus:text-ink-50 focus:shadow-panel"
      >
        Skip to content
      </a>

      <Sidebar className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:flex" footer={<AccountCard />} />

      <MobileHeader onOpenMenu={openMobileNav} />
      <MobileNavDrawer open={isMobileNavOpen} onClose={closeMobileNav} footer={<AccountCard />} />

      <div className="lg:pl-72">
        <main id="main-content" className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8 lg:px-12 lg:pt-12">
          <ProfileNotice />
          <Suspense
            fallback={
              <p role="status" className="flex items-center gap-2 py-16 font-mono text-xs text-ink-400">
                <Spinner className="text-pulse-200" />
                Loading…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
