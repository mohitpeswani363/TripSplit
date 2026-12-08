import * as THREE from 'three'
import { latLonToXYZ } from './sphere'

export const COLORS = {
  pulse600: '#315BFF',
  pulse400: '#548BFF',
  pulse200: '#82C4FF',
  iris: '#7955F4',
  ember: '#F5A641',
  emberLight: '#FFC574',
  star: '#DCE8FF',
} as const

/** Latitude/longitude (degrees) to a point on a sphere of the given radius. */
export function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  return new THREE.Vector3(...latLonToXYZ(lat, lon, radius))
}

let glowTexture: THREE.CanvasTexture | null = null

/** Shared soft radial glow (white → transparent), tinted per use via material colour. */
export function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.25, 'rgba(255,255,255,0.45)')
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.08)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }
  glowTexture = new THREE.CanvasTexture(canvas)
  glowTexture.colorSpace = THREE.SRGBColorSpace
  return glowTexture
}

/** Draws a curve as a line whose vertices carry their position along it (0 → 1). */
export function createProgressLineGeometry(curve: THREE.Curve<THREE.Vector3>, segments: number) {
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getSpacedPoints(segments))
  const progress = new Float32Array(segments + 1)
  for (let i = 0; i <= segments; i++) progress[i] = i / segments
  geometry.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1))
  return geometry
}

/** Flat circle in the XZ plane, drawn as a closed line with per-vertex progress (0 → 1). */
export function createRingGeometry(radius: number, segments: number) {
  const positions = new Float32Array((segments + 1) * 3)
  const progress = new Float32Array(segments + 1)
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 2] = Math.sin(angle) * radius
    progress[i] = i / segments
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1))
  return geometry
}
