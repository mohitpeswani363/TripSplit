import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ConfigErrorScreen } from '@/components/feedback/ConfigErrorScreen'
import { FullScreenLoader } from '@/components/feedback/FullScreenLoader'
import { useAuth } from '../hooks/useAuth'

/** Renders child routes only for signed-in users; everyone else goes to /login. */
export function ProtectedRoute() {
  const { status, configError } = useAuth()
  const location = useLocation()

  if (configError) return <ConfigErrorScreen message={configError} />
  if (status === 'loading') return <FullScreenLoader label="Checking your session…" />
  if (status === 'unauthenticated') {
    // Remember where they were going, so we can send them back after login.
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
