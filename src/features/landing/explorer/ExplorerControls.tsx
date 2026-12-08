import type L from 'leaflet'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/cn'

type ExplorerControlsProps = {
  map: L.Map | null
  className?: string
}

const buttonClass =
  'flex size-11 items-center justify-center text-ink-200 transition-colors duration-200 hover:bg-white/[0.06] hover:text-ink-50 disabled:opacity-40'

/** Minimal zoom buttons (44 px touch targets), styled to match TripSplit instead of Leaflet's defaults. */
export function ExplorerControls({ map, className }: ExplorerControlsProps) {
  return (
    <div
      role="group"
      aria-label="Map zoom"
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-white/10 bg-void-900/85 shadow-panel backdrop-blur-sm',
        className,
      )}
    >
      <button type="button" aria-label="Zoom in" className={buttonClass} disabled={!map} onClick={() => map?.zoomIn()}>
        <Plus className="size-4" aria-hidden />
      </button>
      <span className="h-px bg-white/10" aria-hidden />
      <button type="button" aria-label="Zoom out" className={buttonClass} disabled={!map} onClick={() => map?.zoomOut()}>
        <Minus className="size-4" aria-hidden />
      </button>
    </div>
  )
}
