import L from 'leaflet'
import { useMemo } from 'react'
import { Marker, Popup } from 'react-leaflet'
import type { Destination } from '@/components/three/destinations'

type DestinationMarkerProps = {
  destination: Destination
  selected: boolean
  featured: boolean
  onSelect: () => void
}

const ICON_SIZE = 18

/** Names are static constants, but escape anyway since they go into HTML. */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

/** A glowing map marker with a pulse ring and a permanent name label. */
export function DestinationMarker({ destination, selected, featured, onSelect }: DestinationMarkerProps) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: ['explorer-marker', featured && 'is-featured', selected && 'is-selected'].filter(Boolean).join(' '),
        html: `<span class="explorer-marker__ring"></span><span class="explorer-marker__dot"></span><span class="explorer-marker__label">${escapeHtml(destination.name)}</span>`,
        iconSize: [ICON_SIZE, ICON_SIZE],
        iconAnchor: [ICON_SIZE / 2, ICON_SIZE / 2],
        popupAnchor: [0, -ICON_SIZE / 2],
      }),
    [destination.name, featured, selected],
  )

  return (
    <Marker
      position={[destination.lat, destination.lon]}
      icon={icon}
      title={`${destination.name}, ${destination.country}`}
      alt={destination.name}
      riseOnHover
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{ click: onSelect }}
    >
      <Popup className="explorer-popup" closeButton={false} offset={[0, -4]}>
        <p className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">{destination.country}</p>
        <p className="mt-0.5 font-display text-lg leading-tight text-ink-50">{destination.name}</p>
        <p className="text-xs text-ink-300">{destination.tagline}</p>
      </Popup>
    </Marker>
  )
}
