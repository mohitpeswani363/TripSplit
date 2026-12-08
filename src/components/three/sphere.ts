/**
 * Pure maths for the particle globe. No three.js import, so the lightweight
 * SVG fallback can use it without pulling the 3D library into the main bundle.
 */

/** Seeded PRNG: the globe looks identical on every visit. */
export function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Evenly spread points on a sphere (Fibonacci lattice). Returns [x, y, z, x, y, z, …]. */
export function fibonacciSphere(count: number, radius: number): Float32Array {
  const points = new Float32Array(count * 3)
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2
    const ringRadius = Math.sqrt(1 - y * y)
    const theta = goldenAngle * i
    points[i * 3] = Math.cos(theta) * ringRadius * radius
    points[i * 3 + 1] = y * radius
    points[i * 3 + 2] = Math.sin(theta) * ringRadius * radius
  }
  return points
}

/**
 * Smooth abstract field on the unit sphere (roughly -1.5…1.5). Higher values become
 * brighter, denser "regions": an imagined world, deliberately not a real map.
 */
export function regionField(x: number, y: number, z: number): number {
  return (
    Math.sin(x * 2.1 + 1.3) * Math.sin(y * 2.7 + 0.4) * Math.sin(z * 1.9 + 2.2) +
    0.5 * Math.sin(x * 4.3 + y * 3.1) * Math.sin(z * 3.7 + 0.9)
  )
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1)
  return t * t * (3 - 2 * t)
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3)
}

export const GLOBE_RADIUS = 1.5

/** Starting spin so the destination cluster (South Asia) faces the viewer. */
export const INITIAL_SPIN = 3.0
/** Tilt of the whole globe system (north pole leans towards the viewer). */
export const GLOBE_TILT: [number, number, number] = [0.35, 0, -0.1]
export const SPIN_START: [number, number, number] = [0, INITIAL_SPIN, 0]

/** Scene time used for the single still frame rendered under prefers-reduced-motion. */
export const STATIC_TIME = 7

/** 0 → 1 entrance progress for an element that starts `delay` seconds in. */
export function revealProgress(time: number, delay: number, duration: number): number {
  return easeOutCubic((time - delay) / duration)
}

/** Latitude/longitude in degrees to [x, y, z] on a sphere (three.js axes: y up, +z towards camera). */
export function latLonToXYZ(lat: number, lon: number, radius: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ]
}
