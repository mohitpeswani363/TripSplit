import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { COLORS, createRingGeometry, getGlowTexture } from '../geometry'
import { createFlowLineMaterial } from '../shaders'
import { revealProgress, STATIC_TIME } from '../sphere'

const RING_PRESETS = [
  { radius: 2.05, rotation: [0.18, 0, 0.22], color: COLORS.pulse200, speed: 0.055, base: 0.09, dash: 0 },
  { radius: 2.42, rotation: [-0.3, 0.5, -0.14], color: COLORS.iris, speed: 0.04, base: 0.08, dash: 120 },
  { radius: 2.8, rotation: [0.4, -0.4, 0.28], color: COLORS.pulse400, speed: 0.028, base: 0.05, dash: 0 },
] as const

type OrbitRingsProps = {
  count: number
  travellers: number
  animate: boolean
}

/** Tilted orbital trails around the globe, each carrying a few travelling lights. */
export function OrbitRings({ count, travellers, animate }: OrbitRingsProps) {
  const sprites = useRef<(THREE.Sprite | null)[]>([])
  const glow = useMemo(() => getGlowTexture(), [])

  const rings = useMemo(
    () =>
      RING_PRESETS.slice(0, count).map((preset, index) => {
        const material = createFlowLineMaterial({
          color: preset.color,
          speed: preset.speed,
          offset: index * 0.29,
          base: preset.base,
          dash: preset.dash,
          loop: true,
        })
        const line = new THREE.Line(createRingGeometry(preset.radius, 192), material)
        return { ...preset, line, material, offset: index * 0.29, delay: 0.3 + index * 0.2 }
      }),
    [count],
  )

  useEffect(
    () => () => {
      for (const ring of rings) {
        ring.line.geometry.dispose()
        ring.material.dispose()
      }
    },
    [rings],
  )

  useFrame(({ clock }) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    rings.forEach((ring, ringIndex) => {
      const reveal = animate ? revealProgress(time, ring.delay, 1.6) : 1
      ring.material.uniforms.uTime.value = time
      ring.material.uniforms.uReveal.value = reveal

      for (let k = 0; k < travellers; k++) {
        const sprite = sprites.current[ringIndex * travellers + k]
        if (!sprite) continue
        const progress = (time * ring.speed + ring.offset + k / travellers) % 1
        const angle = progress * Math.PI * 2
        sprite.position.set(Math.cos(angle) * ring.radius, 0, Math.sin(angle) * ring.radius)
        sprite.material.opacity = reveal * (k === 0 ? 0.95 : 0.55)
      }
    })
  })

  return (
    <group>
      {rings.map((ring, ringIndex) => (
        <group key={ringIndex} rotation={ring.rotation as unknown as [number, number, number]}>
          <primitive object={ring.line} />
          {Array.from({ length: travellers }, (_, k) => (
            <sprite
              key={k}
              ref={(sprite: THREE.Sprite | null) => {
                sprites.current[ringIndex * travellers + k] = sprite
              }}
              scale={k === 0 ? [0.15, 0.15, 1] : [0.09, 0.09, 1]}
            >
              <spriteMaterial
                map={glow}
                color={ring.color}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          ))}
        </group>
      ))}
    </group>
  )
}
