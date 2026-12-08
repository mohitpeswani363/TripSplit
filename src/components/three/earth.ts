/**
 * Pure maths for the Earth: converting picked points back to latitude/longitude
 * and working out how to turn the globe so a place faces the camera.
 * Uses the same axes as `latLonToXYZ` in sphere.ts (which also matches three.js
 * SphereGeometry UVs, so equirectangular textures line up with real coordinates).
 */

const RAD_TO_DEG = 180 / Math.PI
const DEG_TO_RAD = Math.PI / 180
const TAU = Math.PI * 2

/** Inverse of `latLonToXYZ`: a point on (or near) the sphere to latitude/longitude in degrees. */
export function xyzToLatLon(x: number, y: number, z: number): { lat: number; lon: number } {
  const radius = Math.hypot(x, y, z) || 1
  const lat = Math.asin(Math.min(1, Math.max(-1, y / radius))) * RAD_TO_DEG
  // latLonToXYZ: x = -r·sinφ·cosθ, z = r·sinφ·sinθ with θ = lon + 180°.
  const theta = Math.atan2(z, -x)
  let lon = theta * RAD_TO_DEG - 180
  if (lon < -180) lon += 360
  if (lon > 180) lon -= 360
  return { lat, lon }
}

/**
 * Y-rotation of the spinning globe that brings a longitude to the front (+z),
 * chosen as the nearest equivalent angle to `currentSpin` so the turn is as short as possible.
 */
export function focusSpinFor(lon: number, currentSpin: number): number {
  const theta = (lon + 180) * DEG_TO_RAD
  // Azimuth of the point around the Y axis, measured from +z towards +x.
  const azimuth = Math.atan2(-Math.cos(theta), Math.sin(theta))
  const base = -azimuth
  const turns = Math.round((currentSpin - base) / TAU)
  return base + turns * TAU
}

/** Tilt (X-rotation) that brings a latitude to the vertical centre of the view. */
export function focusTiltFor(lat: number): number {
  return lat * DEG_TO_RAD
}

/** Dive into a place, and return from it (seconds). */
const DIVE_SECONDS = 1.35
const RETURN_SECONDS = 1.15

/** 1 diving in, -1 returning, 0 idle. */
export type DiveDirection = -1 | 0 | 1

/**
 * Advances a dive's linear progress (0 = resting, 1 = dived in). Instant without animation.
 * Shared by the camera rig and the spinning globe so both stay in step frame by frame.
 */
export function stepDive(progress: number, direction: DiveDirection, delta: number, animate: boolean): number {
  if (direction === 0) return progress
  if (!animate) return direction > 0 ? 1 : 0
  const duration = direction > 0 ? DIVE_SECONDS : RETURN_SECONDS
  const dt = Math.min(delta, 0.05)
  return Math.min(1, Math.max(0, progress + (direction * dt) / duration))
}

export function easeInOutCubic(t: number): number {
  const x = Math.min(Math.max(t, 0), 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
