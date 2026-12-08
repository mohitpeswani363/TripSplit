import { lazy } from 'react'

// Route pages are code-split: each one downloads only when it is first visited.
export const LandingPage = lazy(() =>
  import('@/features/landing/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
)
export const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
export const SignupPage = lazy(() => import('@/features/auth/pages/SignupPage').then((m) => ({ default: m.SignupPage })))
export const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
export const TripsPage = lazy(() => import('@/features/trips/pages/TripsPage').then((m) => ({ default: m.TripsPage })))
export const NewTripPage = lazy(() =>
  import('@/features/trips/pages/NewTripPage').then((m) => ({ default: m.NewTripPage })),
)
export const JoinTripPage = lazy(() =>
  import('@/features/trips/pages/JoinTripPage').then((m) => ({ default: m.JoinTripPage })),
)
export const TripDetailPage = lazy(() =>
  import('@/features/trips/pages/TripDetailPage').then((m) => ({ default: m.TripDetailPage })),
)
export const RoutePlannerPage = lazy(() =>
  import('@/features/trips/pages/RoutePlannerPage').then((m) => ({ default: m.RoutePlannerPage })),
)
export const TripLedgerPage = lazy(() =>
  import('@/features/expenses/pages/TripLedgerPage').then((m) => ({ default: m.TripLedgerPage })),
)
export const LedgerTripsPage = lazy(() =>
  import('@/features/expenses/pages/LedgerTripsPage').then((m) => ({ default: m.LedgerTripsPage })),
)
export const SettingsPage = lazy(() =>
  import('@/features/auth/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
