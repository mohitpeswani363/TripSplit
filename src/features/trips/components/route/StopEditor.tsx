import { Crosshair, MapPinOff } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import {
  STOP_ADDRESS_MAX,
  STOP_NAME_MAX,
  STOP_NOTES_MAX,
  describeStay,
  hasLocation,
  type RouteStopDraft,
  type StopErrors,
} from '../../lib/routePlan'
import { LocationSearch } from './LocationSearch'

type StopEditorProps = {
  stop: RouteStopDraft
  errors: StopErrors | undefined
  picking: boolean
  onChange: (patch: Partial<RouteStopDraft>) => void
  onTogglePick: () => void
}

const ROUND = 1e6

function parseCoordinate(value: string): number | null {
  if (value.trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * ROUND) / ROUND : null
}

/** The fields of one stop: name, location, planned dates and notes. */
export function StopEditor({ stop, errors, picking, onChange, onTogglePick }: StopEditorProps) {
  const id = useId()
  const stay = describeStay(stop)

  return (
    <div className="space-y-5">
      <TextField
        label="Stop name"
        value={stop.name}
        maxLength={STOP_NAME_MAX}
        onChange={(event) => onChange({ name: event.target.value })}
        placeholder="e.g. Jaipur"
        error={errors?.name}
      />

      <TextField
        label="Address or city (optional)"
        value={stop.address}
        maxLength={STOP_ADDRESS_MAX}
        onChange={(event) => onChange({ address: event.target.value })}
        placeholder="e.g. MI Road, Jaipur, Rajasthan"
        error={errors?.address}
      />

      <div className="space-y-3 rounded-lg border border-white/[0.06] bg-void-950/40 p-3.5">
        <LocationSearch
          key={stop.key}
          initialQuery={stop.name}
          onPick={(place) =>
            onChange({
              latitude: Math.round(place.latitude * ROUND) / ROUND,
              longitude: Math.round(place.longitude * ROUND) / ROUND,
              name: stop.name.trim() ? stop.name : place.name.slice(0, STOP_NAME_MAX),
              address: place.label.slice(0, STOP_ADDRESS_MAX),
            })
          }
        />

        <div className="flex flex-wrap gap-2">
          <Button variant={picking ? 'glow' : 'secondary'} size="sm" onClick={onTogglePick} aria-pressed={picking}>
            <Crosshair className="size-4" aria-hidden />
            {picking ? 'Click the map…' : 'Pick on map'}
          </Button>
          {hasLocation(stop) && (
            <Button variant="ghost" size="sm" onClick={() => onChange({ latitude: null, longitude: null })}>
              <MapPinOff className="size-4" aria-hidden />
              Clear location
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CoordinateInput
            id={`${id}-lat`}
            label="Latitude"
            value={stop.latitude}
            min={-90}
            max={90}
            error={errors?.latitude}
            onChange={(latitude) => onChange({ latitude })}
          />
          <CoordinateInput
            id={`${id}-lng`}
            label="Longitude"
            value={stop.longitude}
            min={-180}
            max={180}
            error={errors?.longitude}
            onChange={(longitude) => onChange({ longitude })}
          />
        </div>
      </div>

      <div className="grid gap-4">
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[0.8rem] font-medium tracking-wide text-ink-200">Planned arrival</legend>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
            <TextField
              label="Arrival date"
              className="[&>label]:sr-only"
              type="date"
              value={stop.arrivalDate}
              onChange={(event) => onChange({ arrivalDate: event.target.value })}
              error={errors?.arrivalDate}
            />
            <TextField
              label="Arrival time"
              className="[&>label]:sr-only"
              type="time"
              value={stop.arrivalTime}
              onChange={(event) => onChange({ arrivalTime: event.target.value })}
              error={errors?.arrivalTime}
            />
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[0.8rem] font-medium tracking-wide text-ink-200">Planned departure</legend>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
            <TextField
              label="Departure date"
              className="[&>label]:sr-only"
              type="date"
              value={stop.departureDate}
              min={stop.arrivalDate || undefined}
              onChange={(event) => onChange({ departureDate: event.target.value })}
              error={errors?.departureDate}
            />
            <TextField
              label="Departure time"
              className="[&>label]:sr-only"
              type="time"
              value={stop.departureTime}
              onChange={(event) => onChange({ departureTime: event.target.value })}
              error={errors?.departureTime}
            />
          </div>
        </fieldset>
      </div>
      <p className="-mt-2 font-mono text-xs uppercase tracking-[0.14em] text-ink-400">
        Stay: <span className="text-ink-200">{stay ?? 'add arrival and departure to see it'}</span>
      </p>

      <div>
        <label htmlFor={`${id}-notes`} className="mb-2 block text-[0.8rem] font-medium tracking-wide text-ink-200">
          Notes <span className="font-normal text-ink-500">(optional)</span>
        </label>
        <textarea
          id={`${id}-notes`}
          value={stop.notes}
          maxLength={STOP_NOTES_MAX}
          rows={3}
          onChange={(event) => onChange({ notes: event.target.value })}
          placeholder="Hotel, things to see, who’s booking…"
          aria-invalid={errors?.notes ? true : undefined}
          className={cn(
            'w-full resize-y rounded-lg border bg-void-800/70 px-3.5 py-3 text-sm text-ink-50 placeholder:text-ink-500 focus:outline-none',
            errors?.notes ? 'border-red-400/50' : 'border-white/10 focus:border-pulse-400/70',
          )}
        />
        {errors?.notes && <p className="mt-1.5 text-sm text-red-300">{errors.notes}</p>}
      </div>
    </div>
  )
}

type CoordinateInputProps = {
  id: string
  label: string
  value: number | null
  min: number
  max: number
  error?: string
  onChange: (value: number | null) => void
}

function CoordinateInput({ id, label, value, min, max, error, onChange }: CoordinateInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-ink-300">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        min={min}
        max={max}
        value={value ?? ''}
        onChange={(event) => onChange(parseCoordinate(event.target.value))}
        aria-invalid={error ? true : undefined}
        className={cn(
          'tabular h-10 w-full rounded-lg border bg-void-800/70 px-3 font-mono text-sm text-ink-50 focus:outline-none',
          error ? 'border-red-400/50' : 'border-white/10 focus:border-pulse-400/70',
        )}
      />
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  )
}
