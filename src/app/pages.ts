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
