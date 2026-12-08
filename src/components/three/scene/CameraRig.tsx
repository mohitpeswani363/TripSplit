import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { easeInOutCubic, focusTiltFor, stepDive, type DiveDirection } from '../earth'
import type { GlobeFocus, GlobeFocusEvent } from '../interaction'
import { GLOBE_TILT } from '../sphere'

/** Camera distance at the end of the dive: just over a region of the surface (globe radius 1.5). */
const FOCUS_DISTANCE = 2.6
/** Eased dive progress at which the map starts to reveal. */
const REVEAL_AT = 0.55
/** Largest parallax rotation (radians): the globe never follows the mouse aggressively. */
const PARALLAX_YAW = 0.12
const PARALLAX_PITCH = 0.08
/** Spring frequency (rad/s) of the critically damped parallax: settles in ~1.5 s with no overshoot. */
const SPRING = 3.2

type CameraRigProps = {
  parallax: boolean
  animate: boolean
  baseDistance: number
  offsetRatio: number
  focus: GlobeFocus | null
  onFocusEvent?: (event: GlobeFocusEvent) => void
  children: ReactNode
}

type DiveState = {
  /** 0 = resting, 1 = fully dived in. */
  progress: number
  direction: DiveDirection
  lat: number
  revealed: boolean
}

/**
 * Frames the scene, adds gentle mouse parallax, tilts the globe, and performs the "dive".
 * - Narrow canvases (phones) move the camera back so the globe fits the width.
 * - Wide canvases shift the globe right so the hero text has room on the left.
 * - Parallax uses a critically damped spring: smooth inertia, no jitter, no overshoot.
 * - Diving tilts the chosen latitude to the centre, centres the globe and flies the camera close
 *   (GlobeSpin turns the longitude to face the camera in step).
 * Everything runs in useFrame through refs; React state is never set per frame.
 */
export function CameraRig({ parallax, animate, baseDistance, offsetRatio, focus, onFocusEvent, children }: CameraRigProps) {
  const stage = useRef<THREE.Group>(null)
  const sway = useRef<THREE.Group>(null)
  const tilt = useRef<THREE.Group>(null)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)

  const rest = useRef({ distance: baseDistance, offset: 0 })
  const spring = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  const pointerInside = useRef(false)
  const dive = useRef<DiveState>({ progress: 0, direction: 0, lat: 0, revealed: false })
  const emit = useRef(onFocusEvent)

  useEffect(() => {
    emit.current = onFocusEvent
  }, [onFocusEvent])

  // Resting camera distance and horizontal offset for the canvas shape.
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || size.height === 0) return
    const aspect = size.width / size.height
    const distance = Math.max(baseDistance, (baseDistance * 0.98) / aspect)
    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance
    rest.current = { distance, offset: aspect > 1.25 ? visibleHeight * aspect * offsetRatio : 0 }
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, size.height, baseDistance, offsetRatio, invalidate])

  // Parallax only while the pointer is over the globe; it eases back to centre when it leaves.
  useEffect(() => {
    const enter = () => {
      pointerInside.current = true
    }
    const leave = () => {
      pointerInside.current = false
    }
    canvas.addEventListener('pointerenter', enter)
    canvas.addEventListener('pointerleave', leave)
    return () => {
      canvas.removeEventListener('pointerenter', enter)
      canvas.removeEventListener('pointerleave', leave)
    }
  }, [canvas])

  // Start a dive when a focus is set, and the return trip when it is cleared.
  useEffect(() => {
    const state = dive.current
    if (focus) {
      state.lat = focus.lat
      state.direction = 1
      state.revealed = false
    } else if (state.progress > 0) {
      state.direction = -1
    }
    invalidate()
  }, [focus, invalidate])

  useFrame((state, delta) => {
    const current = dive.current

    // 1. Advance the dive (instantly under reduced motion) and report milestones once.
    if (current.direction !== 0) {
      current.progress = stepDive(current.progress, current.direction, delta, animate)
      const eased = easeInOutCubic(current.progress)
      if (current.direction > 0) {
        if (!current.revealed && eased >= REVEAL_AT) {
          current.revealed = true
          emit.current?.('reveal')
        }
        if (current.progress >= 1) {
          current.direction = 0
          emit.current?.('arrived')
        }
      } else if (current.progress <= 0) {
        current.direction = 0
        emit.current?.('returned')
      }
    }

    // 2. Apply the dive: bring the latitude to the centre, centre the globe and move in close.
    const eased = easeInOutCubic(current.progress)
    if (tilt.current) {
      tilt.current.rotation.x = THREE.MathUtils.lerp(GLOBE_TILT[0], focusTiltFor(current.lat), eased)
      tilt.current.rotation.z = THREE.MathUtils.lerp(GLOBE_TILT[2], 0, eased)
    }
    if (stage.current) stage.current.position.x = rest.current.offset * (1 - eased)
    state.camera.position.z = THREE.MathUtils.lerp(rest.current.distance, FOCUS_DISTANCE, eased)

    // 3. Parallax: a critically damped spring towards a small, clamped target.
    if (sway.current) {
      const dt = Math.min(delta, 0.05)
      const active = parallax && pointerInside.current && current.progress === 0
      const targetX = active ? state.pointer.x * PARALLAX_YAW : 0
      const targetY = active ? -state.pointer.y * PARALLAX_PITCH : 0
      const s = spring.current
      s.vx += (SPRING * SPRING * (targetX - s.x) - 2 * SPRING * s.vx) * dt
      s.vy += (SPRING * SPRING * (targetY - s.y) - 2 * SPRING * s.vy) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      sway.current.rotation.y = s.x
      sway.current.rotation.x = s.y
    }
  })

  return (
    <group ref={stage}>
      <group ref={sway}>
        <group ref={tilt} rotation={GLOBE_TILT}>
          {children}
        </group>
      </group>
    </group>
  )
}
