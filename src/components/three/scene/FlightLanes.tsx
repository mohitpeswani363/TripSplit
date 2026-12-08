import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AirplaneFleet, LANE_PLANE_SCALE } from '../airplane'
import { COLORS, createRingGeometry } from '../geometry'
import type { GlobeInteraction } from '../interaction'
import { createFlowLineMaterial } from '../shaders'
import { GLOBE_RADIUS, revealProgress, STATIC_TIME } from '../sphere'

/**
 * Great-circle lanes just above the clouds. Tilts are varied so lanes cross at different
 * angles; an x tilt near π flips a lane, so some planes fly the other way round.
 * `speed` is in laps per second, `altitude` is a multiple of the globe radius.
 */
const LANE_PRESETS = [
  { tilt: [0.42, 0, 0.18], altitude: 1.075, speed: 0.024, offset: 0.08, color: COLORS.star },
  { tilt: [1.1, 0.3, -0.25], altitude: 1.095, speed: 0.019, offset: 0.46, color: COLORS.pulse200 },
  { tilt: [Math.PI - 0.6, 0.9, 0.2], altitude: 1.06, speed: 0.028, offset: 0.71, color: COLORS.star },
  { tilt: [-0.75, -0.6, 0.55], altitude: 1.085, speed: 0.022, offset: 0.27, color: COLORS.pulse200 },
  { tilt: [Math.PI + 0.3, -1.2, -0.4], altitude: 1.07, speed: 0.026, offset: 0.9, color: COLORS.star },
] as const

/** Higher = shorter contrail (see the flow-line shader's uTrail). */
const CONTRAIL_FADE = 30
/** Lanes step back while a destination is hovered, so its routes stand out. */
const DIMMED = 0.5
const DIM_RATE = 5

const position = new THREE.Vector3()
const heading = new THREE.Vector3()

type FlightLanesProps = {
  count: number
  animate: boolean
  interaction: GlobeInteraction
}

/** Small planes cruising around the globe, each trailing a short fading contrail. */
export function FlightLanes({ count, animate, interaction }: FlightLanesProps) {
  const glowLevel = useRef(1)

  const lanes = useMemo(
    () =>
      LANE_PRESETS.slice(0, count).map((preset, index) => {
        const radius = GLOBE_RADIUS * preset.altitude
        // A ring with no base line: only the glowing trail behind the plane shows.
        const material = createFlowLineMaterial({
          color: preset.color,
          speed: preset.speed,
          offset: preset.offset,
          base: 0,
          loop: true,
          trail: CONTRAIL_FADE,
        })
        material.uniforms.uReveal.value = 1
        const line = new THREE.Line(createRingGeometry(radius, 160), material)
        const rotation = new THREE.Euler(...preset.tilt)
        const quaternion = new THREE.Quaternion().setFromEuler(rotation)
        return { ...preset, radius, material, line, rotation, quaternion, delay: 1.2 + index * 0.25 }
      }),
    [count],
  )
  const fleet = useMemo(() => new AirplaneFleet(count), [count])

  useEffect(
    () => () => {
      for (const lane of lanes) {
        lane.line.geometry.dispose()
        lane.material.dispose()
      }
    },
    [lanes],
  )
  useEffect(() => () => fleet.dispose(), [fleet])

  useFrame(({ clock }, delta) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    const target = interaction.emphasised >= 0 ? DIMMED : 1
    glowLevel.current = animate
      ? THREE.MathUtils.damp(glowLevel.current, target, DIM_RATE, Math.min(delta, 0.1))
      : target

    lanes.forEach((lane, index) => {
      const reveal = animate ? revealProgress(time, lane.delay, 1.6) : 1
      const uniforms = lane.material.uniforms
      uniforms.uTime.value = time
      uniforms.uEmphasis.value = reveal * glowLevel.current

      // Same head as the shader's trail: progress round the ring → angle in the ring's plane.
      const angle = ((time * lane.speed + lane.offset) % 1) * Math.PI * 2
      position.set(Math.cos(angle) * lane.radius, 0, Math.sin(angle) * lane.radius).applyQuaternion(lane.quaternion)
      heading.set(-Math.sin(angle), 0, Math.cos(angle)).applyQuaternion(lane.quaternion)
      fleet.place(index, position, heading, LANE_PLANE_SCALE * reveal, glowLevel.current)
    })
    fleet.commit()
  })

  return (
    <group>
      {lanes.map((lane, index) => (
        <group key={index} rotation={lane.rotation}>
          <primitive object={lane.line} />
        </group>
      ))}
      <primitive object={fleet.mesh} />
    </group>
  )
}
