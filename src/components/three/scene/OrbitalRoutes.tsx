import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AirplaneFleet, ROUTE_PLANE_SCALE } from '../airplane'
import { DESTINATIONS, isRouteConnected, ROUTES } from '../destinations'
import { COLORS, createProgressLineGeometry, getGlowTexture, latLonToVector3 } from '../geometry'
import type { GlobeInteraction } from '../interaction'
import { createFlowLineMaterial } from '../shaders'
import { GLOBE_RADIUS, revealProgress, smoothstep, STATIC_TIME } from '../sphere'

const OVERSHOOT = 1.3 // must match mix(1.3, …) in the flow-line shader
/** Route emphasis: connected to the hovered destination, normal, or dimmed. */
const EMPHASIS_CONNECTED = 1.9
const EMPHASIS_DIMMED = 0.45
const EMPHASIS_RATE = 5
/** The soft engine glow sits just behind each plane, where its contrail (the route's light trail) starts. */
const ENGINE_GLOW_OFFSET = 0.05
/** Half the step, in route progress, used to measure a plane's direction of travel. */
const HEADING_STEP = 0.002

const position = new THREE.Vector3()
const behind = new THREE.Vector3()
const ahead = new THREE.Vector3()
const heading = new THREE.Vector3()

type OrbitalRoutesProps = {
  count: number
  animate: boolean
  interaction: GlobeInteraction
}

/**
 * Arcs lifted above the globe between destinations. A small plane flies each one: it takes
 * off from the first city, rides the head of the arc's light trail (its contrail) and lands.
 */
export function OrbitalRoutes({ count, animate, interaction }: OrbitalRoutesProps) {
  const engineGlows = useRef<(THREE.Sprite | null)[]>([])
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
        return { route, curve, line, material, speed, offset, color, delay: 0.5 + index * 0.12 }
      }),
    [count],
  )
  const fleet = useMemo(() => new AirplaneFleet(count), [count])

  useEffect(
    () => () => {
      for (const route of routes) {
        route.line.geometry.dispose()
        route.material.dispose()
      }
    },
    [routes],
  )
  useEffect(() => () => fleet.dispose(), [fleet])

  useFrame(({ clock }, delta) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    const emphasised = interaction.emphasised
    routes.forEach((route, index) => {
      const reveal = animate ? revealProgress(time, route.delay, 1.4) : 1
      const uniforms = route.material.uniforms
      uniforms.uTime.value = time
      uniforms.uReveal.value = reveal

      // Routes connected to the hovered destination glow; the rest step back.
      const targetEmphasis =
        emphasised < 0 ? 1 : isRouteConnected(route.route, emphasised) ? EMPHASIS_CONNECTED : EMPHASIS_DIMMED
      uniforms.uEmphasis.value = animate
        ? THREE.MathUtils.damp(uniforms.uEmphasis.value, targetEmphasis, EMPHASIS_RATE, Math.min(delta, 0.1))
        : targetEmphasis
      const emphasis: number = uniforms.uEmphasis.value

      // Same head as the shader's trail, so the trail streams out behind the plane.
      const head = (((time * route.speed + route.offset) % 1) + 1) % 1 * OVERSHOOT
      const flying = head <= 1 && reveal >= 1
      // Grows in at take-off and shrinks away on landing.
      const size = flying ? smoothstep(0, 0.06, head) * smoothstep(1, 0.94, head) : 0
      const engineGlow = engineGlows.current[index]
      if (engineGlow) engineGlow.visible = size > 0
      if (size <= 0) {
        fleet.hide(index)
        return
      }

      route.curve.getPointAt(head, position)
      route.curve.getPointAt(Math.max(0, head - HEADING_STEP), behind)
      route.curve.getPointAt(Math.min(1, head + HEADING_STEP), ahead)
      heading.subVectors(ahead, behind).normalize()
      fleet.place(index, position, heading, ROUTE_PLANE_SCALE * size, THREE.MathUtils.clamp(emphasis, 0.5, 1.4))

      if (engineGlow) {
        engineGlow.position.copy(position).addScaledVector(heading, -ENGINE_GLOW_OFFSET * size)
        engineGlow.material.opacity = size * 0.5 * Math.min(1, emphasis)
      }
    })
    fleet.commit()
  })

  return (
    <group>
      {routes.map((route, index) => (
        <group key={index}>
          <primitive object={route.line} />
          <sprite
            ref={(sprite: THREE.Sprite | null) => {
              engineGlows.current[index] = sprite
            }}
            scale={[0.1, 0.1, 1]}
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
      <primitive object={fleet.mesh} />
    </group>
  )
}
