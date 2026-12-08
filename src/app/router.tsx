import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { FullScreenLoader } from '@/components/feedback/FullScreenLoader'
import { AppShell } from '@/components/layout/AppShell'
import { GuestRoute } from '@/features/auth/components/GuestRoute'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { NotFoundPage } from '@/pages/NotFoundPage'
import {
  DashboardPage,
  JoinTripPage,
  LandingPage,
  LedgerTripsPage,
  TripLedgerPage,
  LoginPage,
  NewTripPage,
  RoutePlannerPage,
  SettingsPage,
  SignupPage,
  TripDetailPage,
  TripsPage,
} from './pages'

function fullPage(element: ReactNode) {
  return <Suspense fallback={<FullScreenLoader />}>{element}</Suspense>
}

/**
 * Routes.
 * - /               public landing page (anyone).
 * - /login, /signup only for signed-out visitors (GuestRoute).
 * - /app/*          requires a session (ProtectedRoute) and renders inside <AppShell />.
 * - /join/:code     invitation links; also requires a session (signed-out visitors log in first).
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
  {
    path: '/join/:code',
    element: <ProtectedRoute />,
    children: [{ element: <AppShell />, children: [{ index: true, element: <JoinTripPage /> }] }],
  },
  { path: '*', element: <NotFoundPage standalone /> },
])

function appRoutes() {
  return {
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'trips', element: <TripsPage /> },
      { path: 'trips/new', element: <NewTripPage /> },
      { path: 'join', element: <JoinTripPage /> },
      { path: 'trips/:tripId', element: <TripDetailPage /> },
      { path: 'trips/:tripId/itinerary', element: <RoutePlannerPage /> },
      { path: 'trips/:tripId/expenses', element: <TripLedgerPage section="expenses" /> },
      { path: 'trips/:tripId/settlements', element: <TripLedgerPage section="settlements" /> },
      { path: 'trips/:tripId/insights', element: <TripLedgerPage section="insights" /> },
      { path: 'expenses', element: <LedgerTripsPage section="expenses" /> },
      { path: 'settlements', element: <LedgerTripsPage section="settlements" /> },
      { path: 'map', element: <LedgerTripsPage section="map" /> },
      { path: 'trips/:tripId/map', element: <TripLedgerPage section="map" /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  }
}
