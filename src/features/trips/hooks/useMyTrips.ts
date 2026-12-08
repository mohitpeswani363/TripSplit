import { useAuth } from '@/features/auth/hooks/useAuth'
import { useAsyncData } from '@/hooks/useAsyncData'
import { listMyTrips } from '../api/tripsApi'

/** The signed-in user's trips, loaded from Supabase. Reloads when a different user signs in. */
export function useMyTrips() {
  const { user } = useAuth()
  return useAsyncData(user?.id ?? null, listMyTrips)
}
