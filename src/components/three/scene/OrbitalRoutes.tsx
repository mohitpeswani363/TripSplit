import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DESTINATIONS, ROUTES } from '../destinations'
import { COLORS, createProgressLineGeometry, getGlowTexture, latLonToVector3 } from '../geometry'
import { createFlowLineMaterial } from '../shaders'
import { GLOBE_RADIUS, revealProgress, smoothstep, STATIC_TIME } from '../sphere'

const OVERSHOOT = 1.3 // must match mix(1.3, …) in the flow-line shader

type OrbitalRoutesProps = {
  count: number
  animate: boolean
}

/** Arcs lifted above the globe between destinations, each with a comet-like light travelling along it. */
export function OrbitalRoutes({ count, animate }: OrbitalRoutesProps) {
  const travellers = useRef<(THREE.Sprite | null)[]>([])
  const glow = useMemo(() => getGlowTexture(), [])

  const routes = useMemo(
    () =>
      ROUTES.slice(0, count).map((route, index) => {
        const from = DESTINATIONS[route.from]
        const to = DESTINATIONS[route.to]
        const start = latLonToVector3(from.lat, from.lon, GLOBE_RADIUS)
        const end = latLonToVector3(to.lat, to.lon, GLOBE_RADIUS)
        const lift = GLOBE_RADIUS + 0.16 + start.distanceTo(end) * 0.3
        const curve = new THREE.CubicBezierCurve3(
          start,
          start.clone().lerp(end, 0.25).setLength(lift),
          start.clone().lerp(end, 0.75).setLength(lift),
          end,
        )
        const speed = 0.11 + (index % 3) * 0.025
        const offset = index * 0.37
        const color = route.highlight ? COLORS.ember : COLORS.pulse400
        const material = createFlowLineMaterial({ color, speed, offset, base: route.highlight ? 0.24 : 0.1 })
        const line = new THREE.Line(createProgressLineGeometry(curve, 96), material)
        return { curve, line, material, speed, offset, color, delay: 0.5 + index * 0.12 }
      }),
    [count],
  )

  useEffect(
    () => () => {
      for (const route of routes) {
        route.line.geometry.dispose()
        route.material.dispose()
      }
    },
    [routes],
  )

  useFrame(({ clock }) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    routes.forEach((route, index) => {
      const reveal = animate ? revealProgress(time, route.delay, 1.4) : 1
      route.material.uniforms.uTime.value = time
      route.material.uniforms.uReveal.value = reveal

      const sprite = travellers.current[index]
      if (!sprite) return
      const head = (((time * route.speed + route.offset) % 1) + 1) % 1 * OVERSHOOT
      const visible = head <= 1 && reveal >= 1
      sprite.visible = visible
      if (!visible) return
      sprite.position.copy(route.curve.getPointAt(head))
      const material = sprite.material
      material.opacity = smoothstep(0, 0.06, head) * smoothstep(1, 0.94, head) * 0.95
    })
  })

  return (
    <group>
      {routes.map((route, index) => (
        <group key={index}>
          <primitive object={route.line} />
          <sprite
            ref={(sprite: THREE.Sprite | null) => {
              travellers.current[index] = sprite
            }}
            scale={[0.17, 0.17, 1]}
            visible={false}
          >
            <spriteMaterial
              map={glow}
              color={route.color}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      ))}
    </group>
  )
}
