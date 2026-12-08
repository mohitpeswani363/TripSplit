import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createGlobeMaterial } from '../shaders'
import { createRandom, fibonacciSphere, GLOBE_RADIUS, regionField, revealProgress, smoothstep, STATIC_TIME } from '../sphere'

type ParticleGlobeProps = {
  count: number
  animate: boolean
}

/** The globe surface: thousands of soft points. Brighter, denser points form abstract "regions". */
export function ParticleGlobe({ count, animate }: ParticleGlobeProps) {
  const dpr = useThree((state) => state.viewport.dpr)
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)

  const geometry = useMemo(() => {
    const positions = fibonacciSphere(count, GLOBE_RADIUS)
    const sizes = new Float32Array(count)
    const brightness = new Float32Array(count)
    const seeds = new Float32Array(count)
    const random = createRandom(7)

    for (let i = 0; i < count; i++) {
      const x = positions[i * 3] / GLOBE_RADIUS
      const y = positions[i * 3 + 1] / GLOBE_RADIUS
      const z = positions[i * 3 + 2] / GLOBE_RADIUS
      const region = smoothstep(0.05, 0.6, regionField(x, y, z))
      // A tiny radial jitter keeps the surface from looking machine-perfect.
      const jitter = 1 + (random() - 0.5) * 0.025
      positions[i * 3] *= jitter
      positions[i * 3 + 1] *= jitter
      positions[i * 3 + 2] *= jitter
      brightness[i] = 0.14 + region * 0.72 + random() * 0.14
      sizes[i] = 0.55 + region * 0.8 + random() * 0.35
      seeds[i] = random()
    }

    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    result.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    result.setAttribute('aBright', new THREE.BufferAttribute(brightness, 1))
    result.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    return result
  }, [count])

  const material = useMemo(() => createGlobeMaterial(1), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const uniforms = points.current?.material.uniforms
    if (!uniforms) return
    const time = animate ? clock.elapsedTime : STATIC_TIME
    uniforms.uTime.value = time
    uniforms.uReveal.value = animate ? revealProgress(time, 0, 1.6) : 1
    uniforms.uPixelRatio.value = dpr
  })

  return <points ref={points} geometry={geometry} material={material} />
}
