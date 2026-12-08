import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createAirplaneMaterial } from './shaders'

/** World length of a plane flying a route (the globe radius is 1.5). */
export const ROUTE_PLANE_SCALE = 0.085
/** Cruising planes on the flight lanes are a touch smaller, so they read as further away. */
export const LANE_PLANE_SCALE = 0.07

const BODY = '#EEF3FF'
const TAIL = '#F5A641' // ember, the TripSplit accent
const ENGINE = '#C9D6F2'

/** Gives every vertex of a part one colour and drops the attributes the merge doesn't need. */
function paint(geometry: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  part.deleteAttribute('uv')
  const color = new THREE.Color(hex)
  const count = part.getAttribute('position').count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
  part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return part
}

/** A symmetric swept wing drawn in x/y (x = span, y = towards the nose), then laid flat. */
function sweptWing(span: number, rootLead: number, rootTrail: number, tipLead: number, tipTrail: number, thickness: number) {
  const half = span / 2
  const shape = new THREE.Shape()
  shape.moveTo(0, rootLead)
  shape.lineTo(half, tipLead)
  shape.lineTo(half, tipTrail)
  shape.lineTo(0, rootTrail)
  shape.lineTo(-half, tipTrail)
  shape.lineTo(-half, tipLead)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  // Shape y → +z (towards the nose); the extrusion becomes the thickness, just below y = 0.
  geometry.rotateX(Math.PI / 2)
  return geometry
}

/** The tail fin, drawn in x/y (x = along the fuselage, y = height), then stood upright. */
function tailFin() {
  const shape = new THREE.Shape()
  shape.moveTo(-0.25, 0.02)
  shape.lineTo(-0.41, 0.21)
  shape.lineTo(-0.49, 0.21)
  shape.lineTo(-0.49, 0)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false })
  geometry.rotateY(-Math.PI / 2) // shape x → +z, extrusion → −x
  geometry.translate(0.007, 0, 0) // centre the fin's thickness on the fuselage
  return geometry
}

/** Along the z axis: three.js cylinders and cones stand on y, so tip them forward. */
function alongZ<T extends THREE.BufferGeometry>(geometry: T): T {
  geometry.rotateX(Math.PI / 2)
  return geometry
}

/**
 * A small low-poly airliner (about 360 triangles): 1 unit long, nose towards +z, roof +y,
 * wings along x. White body, ember tail. Built from primitives, so nothing is downloaded.
 */
export function createAirplaneGeometry(): THREE.BufferGeometry {
  const body = alongZ(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 12, 1)).translate(0, 0, 0.06)
  const nose = alongZ(new THREE.SphereGeometry(0.06, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2))
    .scale(1, 1, 2.3)
    .translate(0, 0, 0.34)
  const tailCone = alongZ(new THREE.CylinderGeometry(0.06, 0.016, 0.28, 12, 1)).translate(0, 0, -0.36)
  const wings = sweptWing(1, 0.13, -0.07, -0.1, -0.17, 0.016).translate(0, -0.012, 0.03)
  const tailplane = sweptWing(0.36, 0, -0.09, -0.07, -0.11, 0.01).translate(0, 0.015, -0.37)
  const engines = [-0.21, 0.21].map((x) =>
    alongZ(new THREE.CylinderGeometry(0.03, 0.025, 0.12, 10, 1)).translate(x, -0.05, 0.09),
  )

  const parts = [
    paint(body, BODY),
    paint(nose, BODY),
    paint(tailCone, BODY),
    paint(wings, BODY),
    // The whole tail is ember, so the accent still shows when a plane is seen from above.
    paint(tailplane, TAIL),
    paint(tailFin(), TAIL),
    ...engines.map((engine) => paint(engine, ENGINE)),
  ]
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  if (!merged) throw new Error('Could not build the airplane geometry')
  return merged
}

const right = new THREE.Vector3()
const up = new THREE.Vector3()
const nose = new THREE.Vector3()
const size = new THREE.Vector3()
const placement = new THREE.Matrix4()
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)

/**
 * Orients a plane: nose along `forward` (its direction of travel) and roof pointing away from
 * the Earth's centre, so planes climb on take-off and follow the curve of the globe.
 */
export function composePlaneMatrix(
  target: THREE.Matrix4,
  position: THREE.Vector3,
  forward: THREE.Vector3,
  scale: number,
): THREE.Matrix4 {
  up.copy(position).normalize()
  nose.copy(forward).normalize()
  right.crossVectors(up, nose)
  if (right.lengthSq() < 1e-10) right.set(1, 0, 0) // flying straight up: any wing direction will do
  right.normalize()
  up.crossVectors(nose, right)
  return target.makeBasis(right, up, nose).scale(size.setScalar(scale)).setPosition(position)
}

/**
 * Identical airliners drawn in a single draw call. Each frame: `place` or `hide` every
 * plane, then `commit` once. Render `mesh` with <primitive>, and `dispose` on unmount.
 */
export class AirplaneFleet {
  readonly mesh: THREE.InstancedMesh
  private readonly geometry: THREE.BufferGeometry
  private readonly material: THREE.ShaderMaterial
  private readonly glow: THREE.InstancedBufferAttribute

  constructor(count: number) {
    this.geometry = createAirplaneGeometry()
    this.material = createAirplaneMaterial()
    this.glow = new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1)
    this.glow.setUsage(THREE.DynamicDrawUsage)
    this.geometry.setAttribute('aGlow', this.glow)

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, count)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // Planes move every frame, so bounds computed once at the start would cull them wrongly.
    this.mesh.frustumCulled = false
    for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, HIDDEN)
  }

  /** `glow`: 1 = normal, above 1 = highlighted, below 1 = stepped back. */
  place(index: number, position: THREE.Vector3, forward: THREE.Vector3, scale: number, glow = 1) {
    if (scale <= 1e-4) {
      this.hide(index)
      return
    }
    this.mesh.setMatrixAt(index, composePlaneMatrix(placement, position, forward, scale))
    this.glow.setX(index, glow)
  }

  hide(index: number) {
    this.mesh.setMatrixAt(index, HIDDEN)
  }

  commit() {
    this.mesh.instanceMatrix.needsUpdate = true
    this.glow.needsUpdate = true
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
    this.mesh.dispose()
  }
}
