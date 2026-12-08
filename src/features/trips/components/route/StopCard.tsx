import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, GripVertical, MapPin, Trash2 } from 'lucide-react'
import type { DragEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { describeSchedule, describeStay, hasLocation, stopRoleLabel, type RouteStopDraft, type StopErrors } from '../../lib/routePlan'
import { StopEditor } from './StopEditor'

export type StopCardProps = {
  stop: RouteStopDraft
  index: number
  count: number
  selected: boolean
  picking: boolean
  /** Validation errors, only passed once the user has tried to save. */
  errors: StopErrors | undefined
  dragging: boolean
  dropTarget: boolean
  onSelect: () => void
  onChange: (patch: Partial<RouteStopDraft>) => void
  onRemove: () => void
  onMove: (to: number) => void
  onTogglePick: () => void
  onDragStart: (event: DragEvent) => void
  onDragOver: (event: DragEvent) => void
  onDrop: (event: DragEvent) => void
  onDragEnd: () => void
}

/** One stop in the itinerary timeline. Selecting it opens its editor in place. */
export function StopCard(props: StopCardProps) {
  const { stop, index, count, selected, picking, errors, dragging, dropTarget } = props
  const isEndpoint = index === 0 || index === count - 1
  const name = stop.name.trim() || 'Unnamed stop'
  const stay = describeStay(stop)
  const dates = describeSchedule(stop)
  const hasErrors = Boolean(errors && Object.keys(errors).length > 0)
  const editorId = `stop-editor-${stop.key}`

  return (
    <div
      onDragOver={props.onDragOver}
      onDrop={props.onDrop}
      style={{ viewTransitionName: `stop-${stop.key}` }}
      className={cn(
        'relative rounded-xl border bg-void-900/80 shadow-panel transition-[border-color,box-shadow,opacity] duration-200',
        selected ? 'border-pulse-400/50 shadow-pulse' : 'border-white/[0.08] hover:border-white/15',
        hasErrors && !selected && 'border-red-400/40',
        dragging && 'opacity-40',
        dropTarget && 'ring-2 ring-ember-500/60',
      )}
    >
      <div className="flex items-start gap-2 p-3 sm:gap-3 sm:p-4">
        <button
          type="button"
          draggable
          onDragStart={props.onDragStart}
          onDragEnd={props.onDragEnd}
          className="mt-1.5 hidden cursor-grab text-ink-500 hover:text-ink-200 active:cursor-grabbing sm:block"
          aria-label={`Drag ${name} to reorder (or use the arrow buttons)`}
          tabIndex={-1}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>

        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold tabular',
            selected
              ? 'border-ember-300 bg-ember-500 text-void-950'
              : isEndpoint
                ? 'border-ember-500 bg-void-800 text-ink-50'
                : 'border-pulse-400 bg-void-800 text-ink-50',
          )}
          aria-hidden
        >
          {index + 1}
        </span>

        <button
          type="button"
          onClick={props.onSelect}
          aria-expanded={selected}
          aria-controls={editorId}
          className="min-w-0 flex-1 text-left"
        >
          <span className="block font-mono text-[0.68rem] uppercase tracking-[0.16em] text-ink-400">
            {stopRoleLabel(index, count)}
          </span>
          <span className={cn('mt-0.5 block truncate font-medium', stop.name.trim() ? 'text-ink-50' : 'italic text-ink-400')}>
            {name}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
            {dates && <span>{dates}</span>}
            {stay && <span className="text-ink-300">{stay}</span>}
            {!hasLocation(stop) && (
              <span className="inline-flex items-center gap-1 text-ember-300/90">
                <MapPin className="size-3" aria-hidden />
                No location
              </span>
            )}
            {hasErrors && (
              <span className="inline-flex items-center gap-1 text-red-300">
                <CircleAlert className="size-3" aria-hidden />
                Needs fixing
              </span>
            )}
          </span>
        </button>

        <div className="flex shrink-0 items-center">
          <IconButton label={`Move ${name} up`} disabled={index === 0} onClick={() => props.onMove(index - 1)}>
            <ArrowUp className="size-4" aria-hidden />
          </IconButton>
          <IconButton label={`Move ${name} down`} disabled={index === count - 1} onClick={() => props.onMove(index + 1)}>
            <ArrowDown className="size-4" aria-hidden />
          </IconButton>
          <IconButton label={`Remove ${name}`} onClick={props.onRemove} className="hover:text-red-300">
            <Trash2 className="size-4" aria-hidden />
          </IconButton>
          <IconButton label={selected ? `Close ${name}` : `Edit ${name}`} onClick={props.onSelect}>
            <ChevronDown className={cn('size-4 transition-transform', selected && 'rotate-180')} aria-hidden />
          </IconButton>
        </div>
      </div>

      {selected && (
        <div id={editorId} className="border-t border-white/[0.06] px-3 pb-4 pt-4 sm:px-4">
          <StopEditor stop={stop} errors={errors} picking={picking} onChange={props.onChange} onTogglePick={props.onTogglePick} />
        </div>
      )}
    </div>
  )
}

type IconButtonProps = {
  label: string
  onClick: () => void
  disabled?: boolean
  className?: string
  children: ReactNode
}

function IconButton({ label, onClick, disabled, className, children }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex size-8 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-white/[0.05] hover:text-ink-50 disabled:pointer-events-none disabled:opacity-30',
        className,
      )}
    >
      {children}
    </button>
  )
}
