import { CalendarDays, Lock, Wallet } from 'lucide-react'
import { Eyebrow } from '@/components/ui/PageHeader'
import { formatTripDates, tripLengthDays } from '../lib/tripDates'
import { isIsoDate, type CreateTripFormState } from '../lib/tripSchema'
import { TripRoute } from './TripRoute'

/** Live preview of the trip being created. Shows only what the user typed: nothing invented. */
export function TripPreviewCard({ values, editing = false }: { values: CreateTripFormState; editing?: boolean }) {
  const start = isIsoDate(values.startDate) ? values.startDate : null
  const end = isIsoDate(values.endDate) ? values.endDate : null
  const length = start && end && end >= start ? tripLengthDays(start, end) : null

  return (
    <aside
      aria-label="Trip preview"
      className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-void-900 p-6 shadow-panel sm:p-7"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_90%_0%,rgb(49_91_255/0.18),transparent_70%)]"
        aria-hidden
      />
      <div className="relative">
        <Eyebrow>Preview</Eyebrow>
        <p className="mt-4 line-clamp-2 font-display text-3xl leading-tight text-ink-50">
          {values.name.trim() || <span className="text-ink-500">Your next journey</span>}
        </p>

        <TripRoute
          size="lg"
          origin={values.origin.trim() || null}
          destination={values.destination.trim() || null}
          className="mt-7"
        />

        <dl className="mt-7 space-y-3 border-t border-white/[0.06] pt-5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-2 text-ink-400">
              <CalendarDays className="size-4" aria-hidden />
              Dates
            </dt>
            <dd className="tabular text-right text-ink-100">
              {start || end ? formatTripDates(start, end) : <span className="text-ink-500">Not chosen yet</span>}
              {length !== null && (
                <span className="ml-2 text-ink-400">
                  · {length} {length === 1 ? 'day' : 'days'}
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-2 text-ink-400">
              <Wallet className="size-4" aria-hidden />
              Currency
            </dt>
            <dd className="font-mono text-ink-100">{values.baseCurrency}</dd>
          </div>
        </dl>

        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-ink-400">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {editing ? 'Only trip members can see these details.' : 'Only members can see a trip. You’ll be its admin.'}
        </p>
      </div>
    </aside>
  )
}
