import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createDustMaterial } from '../shaders'
import { createRandom, revealProgress, STATIC_TIME } from '../sphere'

const DUST_TILT: [number, number, number] = [0.12, 0, 0.05]

type OrbitDustProps = {
  count: number
  radius: [number, number]
  animate: boolean
}

/** A sparse vortex of dust orbiting the globe. Inner particles move faster. Motion runs on the GPU. */
export function OrbitDust({ count, radius, animate }: OrbitDustProps) {
  const dpr = useThree((state) => state.viewport.dpr)
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)
  const [innerRadius, outerRadius] = radius

  const geometry = useMemo(() => {
    const random = createRandom(42)
    const positions = new Float32Array(count * 3) // computed in the shader; present for the draw count
    const radii = new Float32Array(count)
    const angles = new Float32Array(count)
    const speeds = new Float32Array(count)
    const heights = new Float32Array(count)
    const brightness = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const r = innerRadius + (outerRadius - innerRadius) * Math.pow(random(), 0.7)
      radii[i] = r
      angles[i] = random() * Math.PI * 2
      speeds[i] = 0.12 + random() * 0.22
      // Thin disc that thickens slightly towards the outside.
      heights[i] = (random() + random() + random() - 1.5) * 0.09 * (r / innerRadius)
      brightness[i] = 0.1 + random() * 0.45
    }

    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    result.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1))
    result.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1))
    result.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
    result.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1))
    result.setAttribute('aBright', new THREE.BufferAttribute(brightness, 1))
    return result
  }, [count, innerRadius, outerRadius])

  const material = useMemo(() => createDustMaterial(1), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const uniforms = points.current?.material.uniforms
    if (!uniforms) return
    const time = animate ? clock.elapsedTime : STATIC_TIME
    uniforms.uTime.value = time
    uniforms.uReveal.value = animate ? revealProgress(time, 0.4, 2) : 1
    uniforms.uPixelRatio.value = dpr
  })

  return <points ref={points} geometry={geometry} material={material} rotation={DUST_TILT} frustumCulled={false} />
}
