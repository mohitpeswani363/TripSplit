import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ConfigErrorScreen } from '@/components/feedback/ConfigErrorScreen'
import { FullScreenLoader } from '@/components/feedback/FullScreenLoader'
import { useAuth } from '../hooks/useAuth'
import { getPostLoginPath } from '../lib/redirect'

/** For login/signup pages: signed-in users are sent on to the app. */
export function GuestRoute() {
  const { status, configError } = useAuth()
  const location = useLocation()

  if (configError) return <ConfigErrorScreen message={configError} />
  if (status === 'loading') return <FullScreenLoader label="Checking your session…" />
  if (status === 'authenticated') return <Navigate to={getPostLoginPath(location.state)} replace />
  return <Outlet />
}
