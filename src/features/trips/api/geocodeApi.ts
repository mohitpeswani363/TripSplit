/**
 * Place search with OpenStreetMap Nominatim (https://nominatim.org).
 * Usage policy: at most 1 request per second, no search-as-you-type, show attribution.
 * So the planner searches only when the user presses Search, and never sends
 * anything but the text they typed.
 */

export type PlaceResult = {
  /** Short name, e.g. "Jaipur". */
  name: string
  /** Full address line from OpenStreetMap. */
  label: string
  latitude: number
  longitude: number
}

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
const MIN_INTERVAL_MS = 1100
let lastRequest = 0

export class GeocodeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GeocodeError'
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const text = query.trim()
  if (text.length < 2) return []

  // Respect Nominatim's 1 request/second limit.
  const wait = lastRequest + MIN_INTERVAL_MS - Date.now()
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastRequest = Date.now()

  const params = new URLSearchParams({ q: text, format: 'jsonv2', limit: '5', addressdetails: '0' })
  let response: Response
  try {
    response = await fetch(`${ENDPOINT}?${params}`, { signal, headers: { 'Accept-Language': 'en' } })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new GeocodeError('Place search is unavailable right now. You can still click the map to set a location.')
  }
  if (response.status === 429) throw new GeocodeError('Too many searches. Wait a moment and try again.')
  if (!response.ok) throw new GeocodeError('Place search failed. You can still click the map to set a location.')

  const rows = (await response.json()) as Array<{ lat?: string; lon?: string; name?: string; display_name?: string }>
  return rows
    .map((row) => ({
      name: row.name || row.display_name?.split(',')[0] || text,
      label: row.display_name ?? '',
      latitude: Number(row.lat),
      longitude: Number(row.lon),
    }))
    .filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude))
}
