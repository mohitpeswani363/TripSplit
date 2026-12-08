import { Plus } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { flushSync } from 'react-dom'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { TransportMode } from '@/types/database'
import { hasLocation, MAX_STOPS, straightLineKm, type RouteStopDraft, type StopErrors } from '../../lib/routePlan'
import { StopCard } from './StopCard'
import { TravelModeSelector } from './TravelModeSelector'

type RouteTimelineProps = {
  stops: RouteStopDraft[]
  selectedKey: string | null
  pickingKey: string | null
  errors: Record<string, StopErrors> | null
  onSelect: (key: string | null) => void
  onTogglePick: (key: string) => void
  onAddAt: (index: number) => void
  onRemove: (key: string) => void
  onMove: (from: number, to: number) => void
  onChange: (key: string, patch: Partial<RouteStopDraft>) => void
  onModeChange: (key: string, mode: TransportMode) => void
}

const kmFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** The itinerary: stop cards joined by legs, each leg with its own travel mode. */
export function RouteTimeline(props: RouteTimelineProps) {
  const { stops, selectedKey, pickingKey, errors } = props
  const reducedMotion = usePrefersReducedMotion()
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const full = stops.length >= MAX_STOPS

  /** Reorders with a smooth cross-fade where the browser supports View Transitions. */
  function move(from: number, to: number) {
    const update = () => props.onMove(from, to)
    if (reducedMotion || typeof document.startViewTransition !== 'function') update()
    else document.startViewTransition(() => flushSync(update))
  }

  function dropAt(index: number, event: DragEvent) {
    event.preventDefault()
    if (dragFrom !== null && dragFrom !== index) move(dragFrom, index)
    setDragFrom(null)
    setDragOver(null)
  }

  return (
    <ol aria-label="Route stops in order">
      {stops.map((stop, index) => {
        const next = stops[index + 1]
        const name = stop.name.trim() || `stop ${index + 1}`
        return (
          <li key={stop.key}>
            <StopCard
              stop={stop}
              index={index}
              count={stops.length}
              selected={stop.key === selectedKey}
              picking={stop.key === pickingKey}
              errors={errors?.[stop.key]}
              dragging={dragFrom === index}
              dropTarget={dragOver === index && dragFrom !== null && dragFrom !== index}
              onSelect={() => props.onSelect(stop.key === selectedKey ? null : stop.key)}
              onChange={(patch) => props.onChange(stop.key, patch)}
              onRemove={() => props.onRemove(stop.key)}
              onMove={(to) => move(index, to)}
              onTogglePick={() => props.onTogglePick(stop.key)}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', String(index))
                setDragFrom(index)
              }}
              onDragOver={(event) => {
                if (dragFrom === null) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                if (dragOver !== index) setDragOver(index)
              }}
              onDrop={(event) => dropAt(index, event)}
              onDragEnd={() => {
                setDragFrom(null)
                setDragOver(null)
              }}
            />

            {next && (
              <div className="relative ml-[1.85rem] border-l border-dashed border-pulse-400/30 py-3 pl-6 sm:ml-[2.85rem]">
                <TravelModeSelector
                  value={stop.modeToNext}
                  onChange={(mode) => props.onModeChange(stop.key, mode)}
                  label={`How you travel from ${name} to ${next.name.trim() || `stop ${index + 2}`}`}
                />
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {hasLocation(stop) && hasLocation(next) && (
                    <span
                      className="font-mono text-[0.7rem] text-ink-400 tabular"
                      title="Straight-line distance between the two points. Not a road, rail or flight distance."
                    >
                      ≈ {kmFormat.format(straightLineKm(stop, next))} km as the crow flies
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => props.onAddAt(index + 1)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-pulse-200 transition-colors hover:text-ink-50 disabled:opacity-40"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Add a stop here
                  </button>
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
