import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Trip } from '@/types/database'
import { formatTimestampDate, formatTripDates, tripLengthDays } from '../lib/tripDates'
import { DetailSection } from './DetailSection'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-ink-400">{label}</dt>
      <dd className="tabular text-right text-sm text-ink-100">{children}</dd>
    </div>
  )
}

export function TripInfoCard({ trip }: { trip: Trip }) {
  const length = trip.start_date && trip.end_date ? tripLengthDays(trip.start_date, trip.end_date) : null
  return (
    <DetailSection title="Trip information" icon={Info}>
      <dl className="divide-y divide-white/[0.06]">
        <Row label="Dates">{formatTripDates(trip.start_date, trip.end_date)}</Row>
        {length !== null && <Row label="Length">{`${length} ${length === 1 ? 'day' : 'days'}`}</Row>}
        <Row label="From">{trip.origin ?? 'Not set'}</Row>
        <Row label="To">{trip.destination ?? 'Not set'}</Row>
        <Row label="Base currency">
          <span className="font-mono">{trip.base_currency}</span>
        </Row>
        <Row label="Created">{formatTimestampDate(trip.created_at)}</Row>
      </dl>
    </DetailSection>
  )
}
