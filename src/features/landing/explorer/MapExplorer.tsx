import 'leaflet/dist/leaflet.css'
import './explorer.css'
import L from 'leaflet'
import { Earth, X } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AttributionControl, MapContainer, TileLayer } from 'react-leaflet'
import { DESTINATIONS, ROUTES } from '@/components/three/destinations'
import { Alert } from '@/components/ui/Alert'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { DestinationMarker } from './DestinationMarker'
import { ExplorerControls } from './ExplorerControls'
import { ExplorerPanel } from './ExplorerPanel'
import { DESTINATION_ZOOM, type ExplorerTarget } from './geo'
import { PreviewBadge } from './PreviewBadge'
import { RouteArcs } from './RouteArcs'

export type ExplorerExitMode = 'back' | 'close'

type MapExplorerProps = {
  target: ExplorerTarget
  /** Screen point the reveal grows from (the click on the Earth, or the button). */
  origin: { x: number; y: number }
  reducedMotion: boolean
  /** The reveal has finished and the globe underneath is fully covered. */
  onOpened: () => void
  /** Called after the exit animation has finished. */
  onExit: (mode: ExplorerExitMode) => void
}

type Phase = 'entering' | 'open' | ExplorerExitMode

const REVEAL_MS = 750
const BACK_MS = 600
const CLOSE_MS = 260
const REDUCED_MS = 160
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const FEATURED = ROUTES[0]

type View = { lat: number; lon: number; zoom: number; id: number }

/**
 * Full-screen dark map of the illustrative destinations (React Leaflet + OpenStreetMap).
 * Lazy-loaded: Leaflet and its CSS download only when someone opens the explorer.
 */
export default function MapExplorer({ target, origin, reducedMotion, onOpened, onExit }: MapExplorerProps) {
  const isMobile = useMediaQuery('(max-width: 767px)')
  const headingId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const [phase, setPhase] = useState<Phase>('entering')
  const [selected, setSelected] = useState<number | null>(target.destination)
  const [view, setView] = useState<View>({ lat: target.lat, lon: target.lon, zoom: target.zoom, id: 0 })
  const [tilesFailed, setTilesFailed] = useState(false)
  const tileLayer = useRef<L.TileLayer>(null)
  const tileStats = useRef({ loaded: 0, failed: 0 })
  const firstFlight = useRef(true)
  const exiting = useRef(false)
  const callbacks = useRef({ onOpened, onExit })

  useEffect(() => {
    callbacks.current = { onOpened, onExit }
  }, [onOpened, onExit])

  // Start the reveal on the next frame so the browser animates from the closed state.
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setPhase('open'))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'open') return
    const id = window.setTimeout(() => callbacks.current.onOpened(), reducedMotion ? REDUCED_MS : REVEAL_MS)
    return () => window.clearTimeout(id)
  }, [phase, reducedMotion])

  const exit = useCallback(
    (mode: ExplorerExitMode) => {
      if (exiting.current) return
      exiting.current = true
      setPhase(mode)
      const duration = reducedMotion ? REDUCED_MS : mode === 'back' ? BACK_MS : CLOSE_MS
      window.setTimeout(() => callbacks.current.onExit(mode), duration)
    },
    [reducedMotion],
  )

  // Modal behaviour: lock page scroll, make the page behind inert, move focus in, restore on close.
  useEffect(() => {
    const root = document.getElementById('root')
    const html = document.documentElement
    const previousOverflow = html.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    html.style.overflow = 'hidden'
    root?.setAttribute('inert', '')
    heading.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = previousOverflow
      root?.removeAttribute('inert')
      previousFocus?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exit('close')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [exit])

  // Fly to the current view. The selected place sits in the part of the map the panel doesn't cover.
  useEffect(() => {
    if (!map) return
    const delay = firstFlight.current && !reducedMotion ? 280 : 0
    firstFlight.current = false
    const id = window.setTimeout(() => {
      const size = map.getSize()
      const offset = isMobile ? L.point(0, size.y * 0.22) : L.point(-190, 0)
      const center = map.unproject(map.project([view.lat, view.lon], view.zoom).add(offset), view.zoom)
      if (reducedMotion) map.setView(center, view.zoom, { animate: false })
      else map.flyTo(center, view.zoom, { duration: 1.6, easeLinearity: 0.25 })
    }, delay)
    return () => window.clearTimeout(id)
  }, [map, view, reducedMotion, isMobile])

  const selectDestination = useCallback((index: number) => {
    const destination = DESTINATIONS[index]
    setSelected(index)
    setView((previous) => ({ lat: destination.lat, lon: destination.lon, zoom: DESTINATION_ZOOM, id: previous.id + 1 }))
  }, [])

  // Show a friendly message if tiles keep failing (offline, blocked, or the tile server is down).
  const tileEvents = useMemo(
    () => ({
      tileload: () => {
        tileStats.current.loaded += 1
        setTilesFailed(false)
      },
      tileerror: () => {
        const stats = tileStats.current
        stats.failed += 1
        if (stats.failed >= 4 && stats.failed > stats.loaded) setTilesFailed(true)
      },
    }),
    [],
  )

  const retryTiles = () => {
    tileStats.current = { loaded: 0, failed: 0 }
    setTilesFailed(false)
    tileLayer.current?.redraw()
  }

  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y),
  )
  const at = `at ${origin.x}px ${origin.y}px`
  const revealStyle: CSSProperties = reducedMotion
    ? { opacity: phase === 'open' ? 1 : 0, transition: `opacity ${REDUCED_MS}ms ease` }
    : phase === 'close'
      ? { clipPath: `circle(${radius}px ${at})`, opacity: 0, transition: `opacity ${CLOSE_MS}ms ease` }
      : {
          clipPath: `circle(${phase === 'open' ? radius : 0}px ${at})`,
          transition: `clip-path ${phase === 'back' ? BACK_MS : REVEAL_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
        }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="explorer fixed inset-0 z-[60] overflow-hidden bg-void-950 text-ink-50"
      style={revealStyle}
    >
      {/* Slight zoom-settle as the map appears: it reads as landing from the globe. */}
      <div
        className="absolute inset-0 transition-transform duration-[900ms] ease-out"
        style={{ transform: `scale(${phase === 'open' || reducedMotion ? 1 : 1.08})` }}
      >
        <MapContainer
          ref={setMap}
          center={[target.lat, target.lon]}
          zoom={3}
          minZoom={2}
          maxZoom={14}
          zoomControl={false}
          attributionControl={false}
          worldCopyJump
          className="h-full w-full"
        >
          <TileLayer ref={tileLayer} url={TILE_URL} attribution={ATTRIBUTION} className="explorer-tiles" eventHandlers={tileEvents} />
          <AttributionControl position={isMobile ? 'topleft' : 'bottomright'} />
          <RouteArcs selected={selected} />
          {DESTINATIONS.map((destination, index) => (
            <DestinationMarker
              key={destination.name}
              destination={destination}
              featured={index === FEATURED.from || index === FEATURED.to}
              selected={selected === index}
              onSelect={() => selectDestination(index)}
            />
          ))}
        </MapContainer>
      </div>

      {/* Soft vignette so the map blends into the page instead of looking embedded. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_rgb(5_8_23/0.85)]" />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-void-950/90 via-void-950/50 to-transparent px-4 pt-4 pb-8 sm:px-5">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3">
          <span className="flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.22em] whitespace-nowrap text-pulse-200 uppercase">
            <span className="h-px w-6 bg-pulse-400/60" aria-hidden />
            Map explorer
          </span>
          <span className="hidden sm:block">
            <PreviewBadge />
          </span>
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => exit('back')} className={buttonClasses({ variant: 'glow', size: 'sm' })}>
            <Earth className="size-4" aria-hidden />
            Back to Earth
          </button>
          <button
            type="button"
            aria-label="Close map explorer"
            onClick={() => exit('close')}
            className="flex size-9 items-center justify-center rounded-lg border border-white/12 bg-void-900/80 text-ink-200 transition-colors hover:border-white/25 hover:text-ink-50"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </header>

      {tilesFailed && (
        <div className="absolute top-20 left-1/2 w-[min(92vw,26rem)] -translate-x-1/2">
          <Alert
            tone="warning"
            title="Map tiles couldn't load"
            action={
              <button type="button" onClick={retryTiles} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                Retry
              </button>
            }
          >
            Check your connection. Destinations and routes are still shown.
          </Alert>
        </div>
      )}

      <ExplorerControls map={map} className="absolute top-32 right-3 md:top-1/2 md:right-5 md:-translate-y-1/2" />

      <ExplorerPanel
        target={target}
        selected={selected}
        onSelect={selectDestination}
        headingId={headingId}
        headingRef={heading}
        className="absolute inset-x-0 bottom-0 max-h-[46svh] rounded-t-2xl md:inset-x-auto md:top-20 md:bottom-auto md:left-5 md:max-h-[calc(100svh-7rem)] md:w-[22.5rem] md:rounded-xl"
      />
    </div>
  )
}
