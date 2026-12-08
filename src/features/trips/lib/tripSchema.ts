import { z } from 'zod'
import type { CurrencyCode } from '@/types/database'

/** Limits match the database checks on public.trips. */
export const TRIP_NAME_MAX = 120
export const PLACE_MAX = 120

export const CURRENCY_OPTIONS: ReadonlyArray<{ code: CurrencyCode; label: string }> = [
  { code: 'INR', label: 'INR · Indian rupee (₹)' },
]

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar date written as YYYY-MM-DD (rejects e.g. 2027-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    year >= 1900 &&
    year <= 2200 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

const requiredText = (emptyMessage: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .max(max, `Keep it under ${max} characters.`)

const requiredDate = (emptyMessage: string) =>
  z.string().trim().min(1, emptyMessage).refine(isIsoDate, 'Enter a valid date.')

const tripFields = z.object({
  name: requiredText('Give your trip a name.', TRIP_NAME_MAX),
  origin: requiredText('Where does the journey start?', PLACE_MAX),
  destination: requiredText('Where are you headed?', PLACE_MAX),
  startDate: requiredDate('Choose a start date.'),
  endDate: requiredDate('Choose an end date.'),
  baseCurrency: z.enum(['INR'], { error: 'Choose a currency.' }),
})

const datePair = tripFields.pick({ startDate: true, endDate: true })

export const createTripSchema = tripFields.refine((trip) => trip.endDate >= trip.startDate, {
  path: ['endDate'],
  message: 'The end date can’t be before the start date.',
  // Check the order as soon as both dates are valid, even while other fields still have errors.
  when: (payload) => datePair.safeParse(payload.value).success,
})

/** Clean values, ready to save. */
export type CreateTripValues = z.infer<typeof createTripSchema>
export type CreateTripField = keyof CreateTripValues
/** Raw form state: everything is a string while the user types. */
export type CreateTripFormState = Record<CreateTripField, string>
export type CreateTripErrors = Partial<Record<CreateTripField, string>>

/** Order used to focus the first invalid field. */
export const CREATE_TRIP_FIELDS: readonly CreateTripField[] = [
  'name',
  'origin',
  'destination',
  'startDate',
  'endDate',
  'baseCurrency',
]

export type CreateTripValidation = { ok: true; values: CreateTripValues } | { ok: false; errors: CreateTripErrors }

export function validateCreateTrip(form: CreateTripFormState): CreateTripValidation {
  const result = createTripSchema.safeParse(form)
  if (result.success) return { ok: true, values: result.data }

  const errors: CreateTripErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && field in form && !errors[field as CreateTripField]) {
      errors[field as CreateTripField] = issue.message
    }
  }
  return { ok: false, errors }
}
