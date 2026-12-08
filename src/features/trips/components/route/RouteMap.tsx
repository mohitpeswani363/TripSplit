import 'leaflet/dist/leaflet.css'
import './route-map.css'
import L from 'leaflet'
import { Crosshair, Maximize2, WifiOff } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AttributionControl, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { TransportMode } from '@/types/database'
import { describeSchedule, describeStay, hasLocation, stopRoleLabel, type RouteStopDraft } from '../../lib/routePlan'
import { travelModeInfo } from '../../lib/travelModes'

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const DEFAULT_CENTER: L.LatLngTuple = [22.5, 79]
const DEFAULT_ZOOM = 4
const MARKER_SIZE = 30
/** The database stores 6 decimals (about 10 cm), so round the same way here. */
const round6 = (value: number) => Math.round(value * 1e6) / 1e6

/** Line styles per mode. Lines are schematic straight connections between stops, never road routes. */
const BASE_LINE: L.PathOptions = { color: '#548bff', weight: 3, opacity: 0.9, lineCap: 'round' }
const MODE_LINE: Partial<Record<TransportMode, L.PathOptions>> = {
  flight: { color: '#82c4ff', dashArray: '2 10' },
  bus: { dashArray: '10 7' },
  motorbike: { dashArray: '6 6' },
  walk: { color: '#c8d0e4', dashArray: '1 8' },
  ferry: { color: '#82c4ff', dashArray: '12 6' },
  other: { color: '#a6b1cb', dashArray: '4 6' },
}

export type RouteMapProps = {
  stops: RouteStopDraft[]
  selectedKey: string | null
  /** When set, the next click on the map places this stop. */
  pickingKey: string | null
  onSelect: (key: string) => void
  onPlace: (key: string, latitude: number, longitude: number) => void
}

/**
 * Interactive OpenStreetMap of the trip's stops (React Leaflet). Lazy-loaded with the planner,
 * so Leaflet never ships in the main bundle.
 */
export default function RouteMap({ stops, selectedKey, pickingKey, onSelect, onPlace }: RouteMapProps) {
  const [tiles, setTiles] = useState<'loading' | 'ready' | 'error'>('loading')
  const tileStats = useRef({ loaded: 0, failed: 0 })
  const [fitRequest, setFitRequest] = useState(0)

  const located = stops.flatMap((stop, index) => (hasLocation(stop) ? [{ stop, index }] : []))
  const legs = stops.slice(0, -1).flatMap((from, index) => {
    const to = stops[index + 1]
    return hasLocation(from) && hasLocation(to) ? [{ key: from.key, from, to, mode: from.modeToNext }] : []
  })
  const picking = pickingKey ? stops.find((stop) => stop.key === pickingKey) : undefined
  const selected = selectedKey ? stops.find((stop) => stop.key === selectedKey) : undefined

  return (
    <div className="route-map relative isolate h-full w-full">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={2}
        worldCopyJump
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url={TILE_URL}
          attribution={ATTRIBUTION}
          className="route-map-tiles"
          eventHandlers={{
            tileload: () => {
              tileStats.current.loaded++
              setTiles('ready')
            },
            tileerror: () => {
              tileStats.current.failed++
              if (tileStats.current.loaded === 0 && tileStats.current.failed >= 4) setTiles('error')
            },
          }}
        />
        <AttributionControl position="bottomright" prefix={false} />
        <FitToRoute points={located.map(({ stop }) => [stop.latitude, stop.longitude] as L.LatLngTuple)} request={fitRequest} />
        <FocusStop stop={selected} />
        <PickOnClick pickingKey={pickingKey} onPlace={onPlace} />

        {legs.map((leg) => (
          <Polyline
            key={`${leg.key}-${leg.to.key}`}
            positions={[
              [leg.from.latitude, leg.from.longitude],
              [leg.to.latitude, leg.to.longitude],
            ]}
            pathOptions={{ ...BASE_LINE, ...MODE_LINE[leg.mode] }}
          >
            <Tooltip permanent direction="center" className="route-leg-label">
              {travelModeInfo(leg.mode).label}
            </Tooltip>
          </Polyline>
        ))}

        {located.map(({ stop, index }) => (
          <StopMarker
            key={stop.key}
            stop={stop}
            index={index}
            count={stops.length}
            selected={stop.key === selectedKey}
            onSelect={onSelect}
            onPlace={onPlace}
          />
        ))}
      </MapContainer>

      {/* Overlays (above Leaflet's panes thanks to `isolate` on the wrapper). */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-[1000] flex justify-center px-14">
        {picking ? (
          <p className="pointer-events-auto flex items-center gap-2 rounded-full border border-ember-500/40 bg-void-900/95 px-4 py-2 text-sm text-ink-50 shadow-panel">
            <Crosshair className="size-4 text-ember-300" aria-hidden />
            Click the map to place {picking.name.trim() || 'this stop'}
          </p>
        ) : tiles === 'loading' ? (
          <p className="rounded-full border border-white/10 bg-void-900/90 px-3 py-1.5 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-ink-300">
            Loading map…
          </p>
        ) : located.length === 0 ? (
          <p className="rounded-full border border-white/10 bg-void-900/90 px-4 py-2 text-sm text-ink-300">
            Set a location on a stop to see it on the map.
          </p>
        ) : null}
      </div>

      {legs.length > 0 && (
        <p className="pointer-events-none absolute bottom-2 left-2 z-[1000] max-w-[16rem] rounded-md bg-void-950/85 px-2.5 py-1.5 text-[11px] leading-snug text-ink-300">
          <span className="font-medium text-ink-100">Schematic route.</span> Lines connect stops in order; they are not
          real roads, rail lines or flight paths.
        </p>
      )}

      {located.length > 0 && (
        <button
          type="button"
          onClick={() => setFitRequest((count) => count + 1)}
          className="absolute right-3 top-3 z-[1000] flex size-9 items-center justify-center rounded-lg border border-white/10 bg-void-900/95 text-ink-100 shadow-panel transition-colors hover:bg-void-800"
          aria-label="Fit the whole route on the map"
          title="Fit route"
        >
          <Maximize2 className="size-4" aria-hidden />
        </button>
      )}

      {tiles === 'error' && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-void-950/80 p-6 text-center">
          <div className="max-w-xs">
            <WifiOff className="mx-auto size-6 text-ink-400" aria-hidden />
            <p className="mt-3 font-medium text-ink-50">The map couldn’t load</p>
            <p className="mt-1 text-sm text-ink-400">
              Check your internet connection. You can keep editing stops; they save without the map.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

type StopMarkerProps = {
  stop: RouteStopDraft & { latitude: number; longitude: number }
  index: number
  count: number
  selected: boolean
  onSelect: (key: string) => void
  onPlace: (key: string, latitude: number, longitude: number) => void
}

function StopMarker({ stop, index, count, selected, onSelect, onPlace }: StopMarkerProps) {
  const isEndpoint = index === 0 || index === count - 1
  const name = stop.name.trim() || 'Unnamed stop'
  const schedule = describeSchedule(stop)
  const stay = describeStay(stop)
  const icon = useMemo(
    () =>
      L.divIcon({
        className: ['route-marker', isEndpoint && 'is-endpoint', selected && 'is-selected'].filter(Boolean).join(' '),
        html: `<span class="route-marker__dot">${index + 1}</span>`,
        iconSize: [MARKER_SIZE, MARKER_SIZE],
        iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE / 2],
      }),
    [index, isEndpoint, selected],
  )
  return (
    <Marker
      position={[stop.latitude, stop.longitude]}
      icon={icon}
      title={`${index + 1}. ${name}${selected ? ' (drag to move)' : ''}`}
      alt={name}
      draggable={selected}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{
        click: () => onSelect(stop.key),
        dragend: (event) => {
          const position = (event.target as L.Marker).getLatLng().wrap()
          onPlace(stop.key, round6(position.lat), round6(position.lng))
        },
      }}
    >
      <Tooltip permanent direction="right" offset={[MARKER_SIZE / 2, 0]} className="route-stop-label">
        {name}
      </Tooltip>
      <Popup className="route-popup" closeButton>
        <p className="route-popup__eyebrow">{stopRoleLabel(index, count)}</p>
        <p className="route-popup__title">{name}</p>
        {stop.address.trim() && <p className="route-popup__line">{stop.address.trim()}</p>}
        {schedule && <p className="route-popup__line">{schedule}</p>}
        {stay && <p className="route-popup__line">Stay: {stay}</p>}
        {stop.notes.trim() && <p className="route-popup__notes">{stop.notes.trim()}</p>}
        <p className="route-popup__coords">
          {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
        </p>
      </Popup>
    </Marker>
  )
}

/** Fits all located stops on screen when their number changes, or when "Fit route" is pressed. */
function FitToRoute({ points, request }: { points: L.LatLngTuple[]; request: number }) {
  const map = useMap()
  const count = points.length
  useEffect(() => {
    if (count === 0) return
    if (count === 1) map.setView(points[0], Math.max(map.getZoom(), 9))
    else map.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 12 })
    // Only re-fit on count changes or explicit requests, not on every marker drag.
  }, [map, count, request]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Pans to the selected stop (gently, or instantly with reduced motion). */
function FocusStop({ stop }: { stop: RouteStopDraft | undefined }) {
  const map = useMap()
  const reducedMotion = usePrefersReducedMotion()
  const latitude = stop?.latitude ?? null
  const longitude = stop?.longitude ?? null
  useEffect(() => {
    if (latitude === null || longitude === null) return
    if (!map.getBounds().pad(-0.15).contains([latitude, longitude])) {
      map.panTo([latitude, longitude], { animate: !reducedMotion, duration: 0.6 })
    }
  }, [map, stop?.key, latitude, longitude, reducedMotion])
  return null
}

function PickOnClick({ pickingKey, onPlace }: Pick<RouteMapProps, 'pickingKey' | 'onPlace'>) {
  const map = useMapEvents({
    click(event) {
      if (!pickingKey) return
      const position = event.latlng.wrap()
      onPlace(pickingKey, round6(position.lat), round6(position.lng))
    },
  })
  useEffect(() => {
    map.getContainer().classList.toggle('is-picking', Boolean(pickingKey))
  }, [map, pickingKey])
  return null
}
