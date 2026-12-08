export type Destination = {
  name: string
  tagline: string
  lat: number
  lon: number
}

/** Glowing destination nodes on the globe. */
export const DESTINATIONS: Destination[] = [
  { name: 'Goa', tagline: 'Beaches and long sunsets', lat: 15.3, lon: 74.1 },
  { name: 'Jaipur', tagline: 'The Pink City', lat: 26.9, lon: 75.8 },
  { name: 'Leh', tagline: 'High passes and clear skies', lat: 34.2, lon: 77.6 },
  { name: 'Kochi', tagline: 'Backwaters and spice routes', lat: 9.9, lon: 76.3 },
  { name: 'Kathmandu', tagline: 'Gateway to the Himalaya', lat: 27.7, lon: 85.3 },
  { name: 'Bangkok', tagline: 'Night markets and temples', lat: 13.7, lon: 100.5 },
  { name: 'Bali', tagline: 'Rice terraces and surf', lat: -8.4, lon: 115.2 },
  { name: 'Dubai', tagline: 'Desert meets skyline', lat: 25.2, lon: 55.3 },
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
