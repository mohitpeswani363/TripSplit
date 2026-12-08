import { Bike, Bus, Car, CarTaxiFront, Footprints, Plane, Route, Ship, TrainFront, type LucideIcon } from 'lucide-react'
import type { TransportMode } from '@/types/database'

export type TravelModeInfo = { mode: TransportMode; label: string; icon: LucideIcon }

/** The modes people pick in the planner, in display order. */
export const TRAVEL_MODES: readonly TravelModeInfo[] = [
  { mode: 'car', label: 'Car', icon: Car },
  { mode: 'cab', label: 'Cab', icon: CarTaxiFront },
  { mode: 'bus', label: 'Bus', icon: Bus },
  { mode: 'train', label: 'Train', icon: TrainFront },
  { mode: 'flight', label: 'Flight', icon: Plane },
  { mode: 'motorbike', label: 'Bike / two-wheeler', icon: Bike },
  { mode: 'walk', label: 'Walking', icon: Footprints },
]

/** Values that exist in the database enum but aren't offered for new legs. Still shown if already saved. */
const OTHER_MODES: readonly TravelModeInfo[] = [
  { mode: 'ferry', label: 'Ferry', icon: Ship },
  { mode: 'other', label: 'Other', icon: Route },
]

export function travelModeInfo(mode: TransportMode): TravelModeInfo {
  return [...TRAVEL_MODES, ...OTHER_MODES].find((info) => info.mode === mode) ?? OTHER_MODES[1]
}

/** Modes to show for a leg: the standard set, plus the leg's current value if it's a legacy one. */
export function modesFor(current: TransportMode): readonly TravelModeInfo[] {
  return TRAVEL_MODES.some((info) => info.mode === current) ? TRAVEL_MODES : [...TRAVEL_MODES, travelModeInfo(current)]
}
