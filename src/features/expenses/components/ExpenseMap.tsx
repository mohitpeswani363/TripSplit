import 'leaflet/dist/leaflet.css'
import { latLngBounds, type LatLngTuple } from 'leaflet'
import { useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { formatPaise } from '@/lib/money'
import type { Expense } from '../lib/ledger'

export default function ExpenseMap({ expenses }: { expenses: Expense[] }) {
  const [tilesUnavailable, setTilesUnavailable] = useState(false)
  const places = new Map<string, { position: LatLngTuple; expenses: Expense[] }>()
  for (const expense of expenses) {
    if (expense.latitude === null || expense.longitude === null) continue
    const key = `${expense.latitude}:${expense.longitude}`
    const place = places.get(key)
    if (place) place.expenses.push(expense)
    else places.set(key, { position: [expense.latitude, expense.longitude], expenses: [expense] })
  }
  if (!places.size) return <Card className="p-5 text-ink-300">Pin an expense to a located itinerary stop to see it on this map.</Card>

  return (
    <div className="space-y-3">
      {tilesUnavailable && <Alert tone="warning">Some map tiles are unavailable. Expense locations are listed below.</Alert>}
      <Card className="isolate overflow-hidden">
        <MapContainer className="h-96 w-full" bounds={latLngBounds([...places.values()].map((place) => place.position))}
          boundsOptions={{ padding: [32, 32], maxZoom: 13 }} scrollWheelZoom={false}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            eventHandlers={{ tileerror: () => setTilesUnavailable(true) }} />
          {[...places].map(([key, place]) => (
            <CircleMarker key={key} center={place.position} radius={9}
              pathOptions={{ color: '#82c4ff', fillColor: '#152c55', fillOpacity: 1 }}>
              <Popup>
                <ul>{place.expenses.map((expense) => (
                  <li key={expense.id}>{expense.title} · {formatPaise(expense.amount_paise)}</li>
                ))}</ul>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </Card>
      <Card className="p-5">
        <h2 className="font-display text-2xl text-ink-50">Pinned expenses</h2>
        <ul className="mt-2 divide-y divide-white/10 text-sm text-ink-200">
          {[...places.values()].flatMap((place) => place.expenses).map((expense) => (
            <li key={expense.id} className="py-2">{expense.title} · {expense.location_name} · {formatPaise(expense.amount_paise)}</li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
