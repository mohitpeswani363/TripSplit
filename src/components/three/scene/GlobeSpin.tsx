import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { easeInOutCubic, focusSpinFor, stepDive, type DiveDirection } from '../earth'
import type { GlobeFocus } from '../interaction'
import { SPIN_START } from '../sphere'

const SPIN_SPEED = 0.045 // radians per second: one turn every ~2.3 minutes

type GlobeSpinProps = {
  animate: boolean
  /** While diving to a place, the globe turns that place to face the camera instead of auto-spinning. */
  focus: GlobeFocus | null
  children: ReactNode
}

/** Rotates the globe surface together with everything pinned to it (nodes, routes). */
export function GlobeSpin({ animate, focus, children }: GlobeSpinProps) {
  const group = useRef<THREE.Group>(null)
  const dive = useRef<{ progress: number; direction: DiveDirection; from: number; to: number }>({
    progress: 0,
    direction: 0,
    from: 0,
    to: 0,
  })
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    const state = dive.current
    if (focus) {
      const current = group.current?.rotation.y ?? SPIN_START[1]
      state.from = current
      state.to = focusSpinFor(focus.lon, current) // shortest way round
      state.direction = 1
    } else if (state.progress > 0) {
      state.direction = -1
    }
    invalidate()
  }, [focus, invalidate])

  useFrame((_, delta) => {
    const spin = group.current
    if (!spin) return
    const state = dive.current

    if (state.direction !== 0) {
      state.progress = stepDive(state.progress, state.direction, delta, animate)
      if (state.direction > 0) spin.rotation.y = THREE.MathUtils.lerp(state.from, state.to, easeInOutCubic(state.progress))
      if (state.progress <= 0 || state.progress >= 1) state.direction = 0
      return
    }
    // Clamp delta so a paused tab doesn't make the globe jump when it resumes.
    if (animate && !focus) spin.rotation.y += Math.min(delta, 0.1) * SPIN_SPEED
  })

  return (
    <group ref={group} rotation={SPIN_START}>
      {children}
    </group>
  )
}
