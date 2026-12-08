import { DESTINATIONS, ROUTES } from '@/components/three/destinations'

/** Where the map explorer opens and which illustrative destination is highlighted. */
export type ExplorerTarget = {
  lat: number
  lon: number
  zoom: number
  /** Index into DESTINATIONS, or null when no preview destination is nearby. */
  destination: number | null
}

const EARTH_RADIUS_KM = 6371
/** A click on the Earth highlights the nearest preview destination within this distance. */
const NEARBY_KM = 1200
export const DESTINATION_ZOOM = 7
const REGION_ZOOM = 5

/** Featured preview route (Goa → Jaipur), used by the "Explore the map" button. */
export const FEATURED_TARGET: ExplorerTarget = { lat: 21.2, lon: 74.8, zoom: REGION_ZOOM, destination: 0 }

type LatLon = { lat: number; lon: number }

/** Great-circle distance in kilometres (haversine formula). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const toRad = Math.PI / 180
  const dLat = (b.lat - a.lat) * toRad
  const dLon = (b.lon - a.lon) * toRad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function nearestDestination(point: LatLon, maxKm = NEARBY_KM): number | null {
  let best: number | null = null
  let bestDistance = maxKm
  DESTINATIONS.forEach((destination, index) => {
    const distance = distanceKm(point, destination)
    if (distance <= bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}

/** A destination click zooms to it; an Earth click zooms to that region and highlights what is nearby. */
export function targetFromSelection(selection: { destination: number | null; lat: number; lon: number }): ExplorerTarget {
  if (selection.destination !== null) {
    const destination = DESTINATIONS[selection.destination]
    return { lat: destination.lat, lon: destination.lon, zoom: DESTINATION_ZOOM, destination: selection.destination }
  }
  return {
    lat: selection.lat,
    lon: selection.lon,
    zoom: REGION_ZOOM,
    destination: nearestDestination(selection),
  }
}

/** Destinations directly connected to `index` by a preview route. */
export function connectedDestinations(index: number): number[] {
  return ROUTES.flatMap((route) => {
    if (route.from === index) return [route.to]
    if (route.to === index) return [route.from]
    return []
  })
}

/**
 * A gently curved "flight path" between two places: a quadratic Bézier in latitude/longitude
 * whose control point is pushed sideways by `bend` × the distance. Returns [lat, lon] pairs.
 */
export function arcPoints(from: LatLon, to: LatLon, segments = 48, bend = 0.2): [number, number][] {
  const dLat = to.lat - from.lat
  const dLon = to.lon - from.lon
  const control = {
    lat: (from.lat + to.lat) / 2 + dLon * bend,
    lon: (from.lon + to.lon) / 2 - dLat * bend,
  }
  const points: [number, number][] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const a = (1 - t) * (1 - t)
    const b = 2 * (1 - t) * t
    const c = t * t
    points.push([a * from.lat + b * control.lat + c * to.lat, a * from.lon + b * control.lon + c * to.lon])
  }
  return points
}

export function formatCoordinates({ lat, lon }: LatLon): string {
  const latitude = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`
  const longitude = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`
  return `${latitude}, ${longitude}`
}
