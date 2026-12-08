export type Destination = {
  name: string
  country: string
  tagline: string
  /** One-line description shown in the landing map explorer. */
  description: string
  /** Real coordinates in degrees (WGS84). */
  lat: number
  lon: number
}

/**
 * Illustrative destinations for the globe and the landing map explorer.
 * Decorative preview data only: never a user's trip.
 */
export const DESTINATIONS: Destination[] = [
  {
    name: 'Goa',
    country: 'India',
    tagline: 'Beaches and long sunsets',
    description: 'Palm-lined beaches, Portuguese-era churches and slow sunsets over the Arabian Sea.',
    lat: 15.4909,
    lon: 73.8278,
  },
  {
    name: 'Jaipur',
    country: 'India',
    tagline: 'The Pink City',
    description: 'Hilltop forts, busy bazaars and the rose-coloured walls of the old city.',
    lat: 26.9124,
    lon: 75.7873,
  },
  {
    name: 'Leh',
    country: 'India',
    tagline: 'High passes and clear skies',
    description: 'A high-altitude town in Ladakh, ringed by Himalayan passes, monasteries and turquoise lakes.',
    lat: 34.1526,
    lon: 77.5771,
  },
  {
    name: 'Kochi',
    country: 'India',
    tagline: 'Backwaters and spice routes',
    description: 'Chinese fishing nets, old spice warehouses and the gateway to the Kerala backwaters.',
    lat: 9.9312,
    lon: 76.2673,
  },
  {
    name: 'Kathmandu',
    country: 'Nepal',
    tagline: 'Gateway to the Himalaya',
    description: 'Temple squares, prayer flags and the starting point for Himalayan treks.',
    lat: 27.7172,
    lon: 85.324,
  },
  {
    name: 'Bangkok',
    country: 'Thailand',
    tagline: 'Night markets and temples',
    description: 'Gilded temples, river ferries and some of the best street food anywhere.',
    lat: 13.7563,
    lon: 100.5018,
  },
  {
    name: 'Bali',
    country: 'Indonesia',
    tagline: 'Rice terraces and surf',
    description: 'Terraced rice fields, surf breaks and island temples, centred on Denpasar.',
    lat: -8.6705,
    lon: 115.2126,
  },
  {
    name: 'Dubai',
    country: 'United Arab Emirates',
    tagline: 'Desert meets skyline',
    description: 'Desert dunes, old souks and a skyline that rises straight out of the sand.',
    lat: 25.2048,
    lon: 55.2708,
  },
]

/** Routes between destinations (indexes into DESTINATIONS). Listed by importance. */
export const ROUTES: { from: number; to: number; highlight?: boolean }[] = [
  { from: 0, to: 1, highlight: true }, // the featured journey, drawn in ember
  { from: 1, to: 2 },
  { from: 0, to: 3 },
  { from: 2, to: 4 },
  { from: 7, to: 0 },
  { from: 4, to: 5 },
  { from: 5, to: 6 },
]

export function countRoutesFor(index: number, routeCount: number): number {
  return ROUTES.slice(0, routeCount).filter((route) => route.from === index || route.to === index).length
}

export function isRouteConnected(route: { from: number; to: number }, index: number): boolean {
  return index >= 0 && (route.from === index || route.to === index)
}
