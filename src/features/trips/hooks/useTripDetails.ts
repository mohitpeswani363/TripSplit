import { useAuth } from '@/features/auth/hooks/useAuth'
import { useAsyncData } from '@/hooks/useAsyncData'
import { fetchTripDetails } from '../api/tripsApi'

/** One trip with its members, stops and expense totals. data = null means not found or no access. */
export function useTripDetails(tripId: string) {
  const { user } = useAuth()
  return useAsyncData(user ? `${user.id}:${tripId}` : null, () => fetchTripDetails(tripId))
}
