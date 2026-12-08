import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { xyzToLatLon } from '../earth'
import { createGlobeMaterial } from '../shaders'
import { createRandom, fibonacciSphere, GLOBE_RADIUS, revealProgress, STATIC_TIME } from '../sphere'
import { WATER_MASK_URL } from '../textures'

/** Just above the clouds, so the particles read as a holographic "data layer" over the continents. */
const SHELL_RADIUS = GLOBE_RADIUS * 1.022
const MASK_WIDTH = 512
const MASK_HEIGHT = 256

type ParticleGlobeProps = {
  /** Points sampled evenly over the sphere; only those over land are kept (roughly 29%). */
  count: number
  animate: boolean
}

/** Reads the ocean mask's red channel (ocean = bright, land = dark) once, at low resolution. */
function readMask(image: CanvasImageSource): Uint8ClampedArray | null {
  const canvas = document.createElement('canvas')
  canvas.width = MASK_WIDTH
  canvas.height = MASK_HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  context.drawImage(image, 0, 0, MASK_WIDTH, MASK_HEIGHT)
  return context.getImageData(0, 0, MASK_WIDTH, MASK_HEIGHT).data
}

/** A faint shell of soft points over the continents only: TripSplit's particle identity on a real Earth. */
export function ParticleGlobe({ count, animate }: ParticleGlobeProps) {
  const dpr = useThree((state) => state.viewport.dpr)
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)
  const waterMask = useLoader(THREE.TextureLoader, WATER_MASK_URL)

  const geometry = useMemo(() => {
    const mask = readMask(waterMask.image as CanvasImageSource)
    const samples = fibonacciSphere(count, SHELL_RADIUS)
    const random = createRandom(7)
    const positions: number[] = []
    const sizes: number[] = []
    const brightness: number[] = []
    const seeds: number[] = []

    for (let i = 0; i < count; i++) {
      const x = samples[i * 3]
      const y = samples[i * 3 + 1]
      const z = samples[i * 3 + 2]
      const { lat, lon } = xyzToLatLon(x, y, z)
      const column = Math.min(MASK_WIDTH - 1, Math.floor(((lon + 180) / 360) * MASK_WIDTH))
      const row = Math.min(MASK_HEIGHT - 1, Math.floor(((90 - lat) / 180) * MASK_HEIGHT))
      const isOcean = !mask || mask[(row * MASK_WIDTH + column) * 4] > 110
      // Skip oceans and the polar ice caps (which would otherwise read as solid land).
      if (isOcean || Math.abs(lat) > 72) continue

      // A tiny radial jitter keeps the surface from looking machine-perfect.
      const jitter = 1 + (random() - 0.5) * 0.012
      positions.push(x * jitter, y * jitter, z * jitter)
      brightness.push(0.3 + random() * 0.55)
      sizes.push(0.55 + random() * 0.5)
      seeds.push(random())
    }

    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    result.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1))
    result.setAttribute('aBright', new THREE.Float32BufferAttribute(brightness, 1))
    result.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
    return result
  }, [count, waterMask])

  const material = useMemo(() => createGlobeMaterial(1, { size: 10, opacity: 0.6 }), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const uniforms = points.current?.material.uniforms
    if (!uniforms) return
    const time = animate ? clock.elapsedTime : STATIC_TIME
    uniforms.uTime.value = time
    uniforms.uReveal.value = animate ? revealProgress(time, 0.3, 1.6) : 1
    uniforms.uPixelRatio.value = dpr
  })

  return <points ref={points} geometry={geometry} material={material} />
}
