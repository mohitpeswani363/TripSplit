import { useId } from 'react'
import { cn } from '@/lib/cn'
import type { TransportMode } from '@/types/database'
import { modesFor } from '../../lib/travelModes'

type TravelModeSelectorProps = {
  value: TransportMode
  onChange: (mode: TransportMode) => void
  /** Accessible name, e.g. "Travel from Delhi to Jaipur". */
  label: string
  disabled?: boolean
}

/**
 * One leg's travel mode as a radio group (native radios, so arrow keys work).
 * Only icons are visible on small chips; the label is always available to screen readers.
 */
export function TravelModeSelector({ value, onChange, label, disabled }: TravelModeSelectorProps) {
  const name = useId()
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {modesFor(value).map(({ mode, label: modeLabel, icon: Icon }) => {
          const checked = mode === value
          return (
            <label
              key={mode}
              title={modeLabel}
              className={cn(
                'relative flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember-500',
                checked
                  ? 'border-pulse-400/60 bg-pulse-600/20 text-ink-50'
                  : 'border-white/10 bg-white/[0.02] text-ink-400 hover:border-white/20 hover:text-ink-100',
              )}
            >
              <input
                type="radio"
                name={name}
                value={mode}
                checked={checked}
                onChange={() => onChange(mode)}
                className="sr-only"
              />
              <Icon className="size-3.5 shrink-0" aria-hidden />
              <span className={cn(!checked && 'sr-only')}>{modeLabel}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
