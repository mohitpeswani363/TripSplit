import { HandCoins, Map as MapIcon, Plane, PlaneTakeoff, ReceiptText, Settings } from 'lucide-react'
import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { FullScreenLoader } from '@/components/feedback/FullScreenLoader'
import { AppShell } from '@/components/layout/AppShell'
import { GuestRoute } from '@/features/auth/components/GuestRoute'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { DashboardPage, LandingPage, LoginPage, SignupPage } from './pages'

function fullPage(element: ReactNode) {
  return <Suspense fallback={<FullScreenLoader />}>{element}</Suspense>
}

/**
 * Routes.
 * - /               public landing page (anyone).
 * - /login, /signup only for signed-out visitors (GuestRoute).
 * - /app/*          requires a session (ProtectedRoute) and renders inside <AppShell />.
 * Routes using <ComingSoonPage /> are placeholders for features built in later milestones.
 */
export const router = createBrowserRouter([
  { path: '/', element: fullPage(<LandingPage />) },
  {
    element: <GuestRoute />,
    children: [
      { path: '/login', element: fullPage(<LoginPage />) },
      { path: '/signup', element: fullPage(<SignupPage />) },
    ],
  },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [appRoutes()],
  },
  { path: '*', element: <NotFoundPage standalone /> },
])

function appRoutes() {
  return {
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'trips',
        element: (
          <ComingSoonPage
            icon={Plane}
            title="Trips"
            description="All your group trips in one place: upcoming, ongoing and past."
          />
        ),
      },
      {
        path: 'trips/new',
        element: (
          <ComingSoonPage
            icon={PlaneTakeoff}
            title="Create a trip"
            description="Name your trip, set dates and invite your travel companions."
          />
        ),
      },
      {
        path: 'expenses',
        element: (
          <ComingSoonPage
            icon={ReceiptText}
            title="Expenses"
            description="Log shared costs as you travel and choose exactly who they’re split between."
          />
        ),
      },
      {
        path: 'settlements',
        element: (
          <ComingSoonPage
            icon={HandCoins}
            title="Settlements"
            description="See who owes whom and settle up with the fewest possible payments."
          />
        ),
      },
      {
        path: 'map',
        element: (
          <ComingSoonPage
            icon={MapIcon}
            title="Trip map"
            description="See where your money went: every expense pinned on an interactive map."
          />
        ),
      },
      {
        path: 'settings',
        element: (
          <ComingSoonPage
            icon={Settings}
            title="Settings"
            description="Manage your profile, default currency and notification preferences."
          />
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  }
}
