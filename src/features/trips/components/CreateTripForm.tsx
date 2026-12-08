import { CalendarDays, ChevronDown, Flag, MapPin, Navigation, Wallet } from 'lucide-react'
import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import type { Trip } from '@/types/database'
import { createTrip, updateTrip } from '../api/tripsApi'
import { toTripErrorMessage } from '../lib/tripErrors'
import {
  CREATE_TRIP_FIELDS,
  CURRENCY_OPTIONS,
  PLACE_MAX,
  TRIP_NAME_MAX,
  validateCreateTrip,
  type CreateTripField,
  type CreateTripFormState,
} from '../lib/tripSchema'
import { TripPreviewCard } from './TripPreviewCard'

const EMPTY_FORM: CreateTripFormState = {
  name: '',
  origin: '',
  destination: '',
  startDate: '',
  endDate: '',
  baseCurrency: 'INR',
}

/** State passed to the trip page so it can confirm the trip was just created. */
export type TripCreatedState = { created: true }

type EditProps = { trip: Trip; onClose: () => void; onSaved: () => void }

export function CreateTripForm({ edit }: { edit?: EditProps }) {
  const navigate = useNavigate()
  const formId = useId()
  const fieldId = (field: CreateTripField) => `${formId}-${field}`

  const [values, setValues] = useState<CreateTripFormState>(() => edit ? {
    name: edit.trip.name, origin: edit.trip.origin ?? '', destination: edit.trip.destination ?? '',
    startDate: edit.trip.start_date ?? '', endDate: edit.trip.end_date ?? '', baseCurrency: 'INR',
  } : EMPTY_FORM)
  const [touched, setTouched] = useState<Partial<Record<CreateTripField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validation = validateCreateTrip(values)
  const errors = validation.ok ? {} : validation.errors
  // Show a field's error once the user has left it, or after they try to submit.
  const errorFor = (field: CreateTripField) => (submitted || touched[field] ? errors[field] : undefined)

  const markTouched = (field: CreateTripField) => setTouched((current) => ({ ...current, [field]: true }))

  const handleChange =
    (field: CreateTripField, touchOnChange = false) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target
      setValues((current) => ({ ...current, [field]: value }))
      // Date pickers commit a full value on change, so validate them right away.
      if (touchOnChange) markTouched(field)
    }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSubmitted(true)
    setSubmitError(null)

    const result = validateCreateTrip(values)
    if (!result.ok) {
      const firstInvalid = CREATE_TRIP_FIELDS.find((field) => result.errors[field])
      if (firstInvalid) document.getElementById(fieldId(firstInvalid))?.focus()
      return
    }

    setSaving(true)
    try {
      if (edit) {
        await updateTrip(edit.trip, result.values)
        edit.onSaved()
        return
      }
      const trip = await createTrip(result.values)
      navigate(`/app/trips/${trip.id}`, { state: { created: true } satisfies TripCreatedState })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : toTripErrorMessage(error))
      setSaving(false)
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Card className="p-6 sm:p-8">
        <form noValidate onSubmit={handleSubmit} className="space-y-8" aria-describedby={`${formId}-required`}>
          <p id={`${formId}-required`} className="sr-only">
            All fields are required.
          </p>

          <fieldset className="space-y-5">
            <legend className="mb-5 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-ink-400">
              The trip
            </legend>
            <TextField
              id={fieldId('name')}
              label="Trip name"
              icon={Flag}
              placeholder="Goa with the college gang"
              autoComplete="off"
              maxLength={TRIP_NAME_MAX}
              value={values.name}
              onChange={handleChange('name')}
              onBlur={() => markTouched('name')}
              error={errorFor('name')}
              required
              disabled={saving}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id={fieldId('origin')}
                label="Origin city"
                icon={Navigation}
                placeholder="Mumbai"
                autoComplete="off"
                maxLength={PLACE_MAX}
                value={values.origin}
                onChange={handleChange('origin')}
                onBlur={() => markTouched('origin')}
                error={errorFor('origin')}
                required
                disabled={saving}
              />
              <TextField
                id={fieldId('destination')}
                label="Destination city"
                icon={MapPin}
                placeholder="Goa"
                autoComplete="off"
                maxLength={PLACE_MAX}
                value={values.destination}
                onChange={handleChange('destination')}
                onBlur={() => markTouched('destination')}
                error={errorFor('destination')}
                required
                disabled={saving}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-5">
            <legend className="mb-5 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-ink-400">
              When and how you’ll pay
            </legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id={fieldId('startDate')}
                label="Start date"
                type="date"
                icon={CalendarDays}
                value={values.startDate}
                onChange={handleChange('startDate', true)}
                onBlur={() => markTouched('startDate')}
                error={errorFor('startDate')}
                required
                disabled={saving}
              />
              <TextField
                id={fieldId('endDate')}
                label="End date"
                type="date"
                icon={CalendarDays}
                min={values.startDate || undefined}
                value={values.endDate}
                onChange={handleChange('endDate', true)}
                onBlur={() => markTouched('endDate')}
                error={errorFor('endDate')}
                required
                disabled={saving}
              />
            </div>
            <CurrencySelect
              id={fieldId('baseCurrency')}
              value={values.baseCurrency}
              onChange={handleChange('baseCurrency', true)}
              error={errorFor('baseCurrency')}
              disabled={saving}
            />
          </fieldset>

          {submitError && (
            <Alert tone="error" title={edit ? "Your changes weren’t saved" : "Your trip wasn’t created"}>
              {submitError}
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-end">
            {edit ? <Button variant="ghost" disabled={saving} onClick={edit.onClose}>Cancel</Button> : <ButtonLink to="/app/trips" variant="ghost">
              Cancel
            </ButtonLink>}
            <Button type="submit" variant="primary" size="lg" loading={saving}>
              {saving ? 'Saving…' : edit ? 'Save changes' : 'Create trip'}
            </Button>
          </div>
        </form>
      </Card>

      <div className="lg:sticky lg:top-8">
        <TripPreviewCard values={values} editing={Boolean(edit)} />
      </div>
    </div>
  )
}

type CurrencySelectProps = {
  id: string
  value: string
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
  error?: string
  disabled?: boolean
}

/** Styled like TextField. INR is the only currency for now, because all money is stored in paise. */
function CurrencySelect({ id, value, onChange, error, disabled }: CurrencySelectProps) {
  const messageId = `${id}-message`
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[0.8rem] font-medium tracking-wide text-ink-200">
        Base currency
      </label>
      <div
        className={cn(
          'group relative flex h-12 items-center gap-3 rounded-lg border bg-void-800/70 px-3.5 transition-[border-color,box-shadow]',
          error
            ? 'border-red-400/50'
            : 'border-white/10 hover:border-white/20 focus-within:border-pulse-400/70 focus-within:shadow-[0_0_0_3px_rgb(84_139_255/0.15)]',
        )}
      >
        <Wallet className="size-[18px] shrink-0 text-ink-400 group-focus-within:text-pulse-200" aria-hidden />
        <select
          id={id}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-6 text-[0.95rem] text-ink-50 focus:outline-none disabled:opacity-60"
        >
          {CURRENCY_OPTIONS.map((option) => (
            <option key={option.code} value={option.code} className="bg-void-900">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-ink-400" aria-hidden />
      </div>
      {error ? (
        <p id={messageId} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      ) : (
        <p id={messageId} className="mt-2 text-xs text-ink-400">
          Every amount on this trip is kept in Indian rupees, exact to the paisa.
        </p>
      )}
    </div>
  )
}
