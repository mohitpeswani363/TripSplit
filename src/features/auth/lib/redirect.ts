const AUTH_PATHS = new Set(['/login', '/signup'])
const DASHBOARD_PATH = '/app'

/**
 * Where to send a user after they sign in: the protected page they originally
 * asked for (saved by ProtectedRoute in location.state), or the dashboard.
 * Only same-site paths are accepted, so this can't be abused as an open redirect.
 */
export function getPostLoginPath(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) return DASHBOARD_PATH
  const from = (state as { from?: { pathname?: unknown; search?: unknown } }).from
  const pathname = from?.pathname
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) return DASHBOARD_PATH
  if (AUTH_PATHS.has(pathname)) return DASHBOARD_PATH
  const search = typeof from?.search === 'string' ? from.search : ''
  return pathname + search
}
