/**
 * Public API of the trips feature. Other features (e.g. the dashboard) import
 * from here, never from the feature's internal folders.
 */
export { TripGrid, TripGridSkeleton } from './components/TripGrid'
export { useMyTrips } from './hooks/useMyTrips'
export { getTripPhase, todayIso } from './lib/tripDates'
export { toTripErrorMessage } from './lib/tripErrors'
export type { TripSummary } from './types'
