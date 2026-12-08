import { useMediaQuery } from './useMediaQuery'

/** True when the user has asked their OS/browser to minimise animation. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}
