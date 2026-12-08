import { MapPin, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { GeocodeError, searchPlaces, type PlaceResult } from '../../api/geocodeApi'

type SearchState =
  | { status: 'idle' }
  | { status: 'searching' }
  | { status: 'done'; results: PlaceResult[] }
  | { status: 'error'; message: string }

type LocationSearchProps = {
  /** Text to start with (usually the stop's name). */
  initialQuery: string
  onPick: (place: PlaceResult) => void
}

/**
 * Finds a place with OpenStreetMap Nominatim. Searches only when the user presses
 * Search or Enter (their usage policy forbids search-as-you-type).
 */
export function LocationSearch({ initialQuery, onPick }: LocationSearchProps) {
  const id = useId()
  const [query, setQuery] = useState(initialQuery)
  const [state, setState] = useState<SearchState>({ status: 'idle' })
  const abort = useRef<AbortController | null>(null)

  useEffect(() => () => abort.current?.abort(), [])

  async function run() {
    if (query.trim().length < 2) {
      setState({ status: 'error', message: 'Type at least 2 letters to search.' })
      return
    }
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setState({ status: 'searching' })
    try {
      const results = await searchPlaces(query, controller.signal)
      if (!controller.signal.aborted) setState({ status: 'done', results })
    } catch (error) {
      if (controller.signal.aborted) return
      setState({
        status: 'error',
        message: error instanceof GeocodeError ? error.message : 'Place search failed. You can still pick on the map.',
      })
    }
  }

  return (
    <div>
      <label htmlFor={`${id}-q`} className="mb-2 block text-[0.8rem] font-medium tracking-wide text-ink-200">
        Find the place
      </label>
      <div className="flex gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-void-800/70 px-3 focus-within:border-pulse-400/70">
          <Search className="size-4 shrink-0 text-ink-400" aria-hidden />
          <input
            id={`${id}-q`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void run()
              }
            }}
            placeholder="City, landmark or address"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink-50 placeholder:text-ink-500 focus:outline-none"
          />
        </div>
        <Button variant="secondary" size="sm" className="h-10" onClick={() => void run()} loading={state.status === 'searching'}>
          Search
        </Button>
      </div>

      <div aria-live="polite" className="mt-2">
        {state.status === 'searching' && (
          <p className="flex items-center gap-2 text-xs text-ink-400">
            <Spinner className="size-3.5" /> Searching OpenStreetMap…
          </p>
        )}
        {state.status === 'error' && <p className="text-xs text-red-300">{state.message}</p>}
        {state.status === 'done' && state.results.length === 0 && (
          <p className="text-xs text-ink-400">No places found. Try another spelling, or pick the spot on the map.</p>
        )}
        {state.status === 'done' && state.results.length > 0 && (
          <ul className="overflow-hidden rounded-lg border border-white/[0.08] bg-void-950/60">
            {state.results.map((place) => (
              <li key={`${place.latitude},${place.longitude},${place.label}`} className="border-b border-white/[0.06] last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    onPick(place)
                    setState({ status: 'idle' })
                  }}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-pulse-200" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm text-ink-50">{place.name}</span>
                    <span className="block truncate text-xs text-ink-400">{place.label}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {state.status !== 'idle' && (
          <p className="mt-1.5 text-[0.7rem] text-ink-500">
            Search by{' '}
            <a href="https://nominatim.openstreetmap.org/" target="_blank" rel="noreferrer" className="underline hover:text-ink-300">
              OpenStreetMap Nominatim
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
