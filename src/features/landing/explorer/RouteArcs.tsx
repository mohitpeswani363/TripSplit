import { Fragment, useMemo } from 'react'
import { Polyline } from 'react-leaflet'
import { DESTINATIONS, isRouteConnected, ROUTES } from '@/components/three/destinations'
import { arcPoints } from './geo'

const EMBER = '#F5A641'
const PULSE = '#548BFF'

type RouteArcsProps = {
  /** Destination whose routes are highlighted, or null. */
  selected: number | null
}

/** Curved preview routes: a soft base line plus a slowly flowing dashed light on top. */
export function RouteArcs({ selected }: RouteArcsProps) {
  const arcs = useMemo(
    () =>
      ROUTES.map((route) => ({
        route,
        key: `${route.from}-${route.to}`,
        points: arcPoints(DESTINATIONS[route.from], DESTINATIONS[route.to]),
      })),
    [],
  )

  return (
    <>
      {arcs.map(({ route, key, points }) => {
        const active = selected !== null && isRouteConnected(route, selected)
        const dimmed = selected !== null && !active
        const color = active || (selected === null && route.highlight) ? EMBER : PULSE
        return (
          // Leaflet reads className only on creation, so the key includes the state.
          <Fragment key={`${key}-${active}-${dimmed}`}>
            <Polyline
              positions={points}
              interactive={false}
              pathOptions={{ color, weight: active ? 7 : 5, opacity: dimmed ? 0.08 : 0.18, lineCap: 'round' }}
            />
            <Polyline
              positions={points}
              interactive={false}
              pathOptions={{
                color,
                weight: active ? 2.5 : 1.75,
                opacity: dimmed ? 0.3 : 0.95,
                lineCap: 'round',
                className: 'explorer-route-flow',
              }}
            />
          </Fragment>
        )
      })}
    </>
  )
}
