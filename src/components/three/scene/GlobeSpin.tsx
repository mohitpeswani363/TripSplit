import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { SPIN_START } from '../sphere'

const SPIN_SPEED = 0.045 // radians per second: one turn every ~2.3 minutes

type GlobeSpinProps = {
  animate: boolean
  children: ReactNode
}

/** Slowly rotates the globe surface together with everything pinned to it (nodes, routes). */
export function GlobeSpin({ animate, children }: GlobeSpinProps) {
  const group = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    // Clamp delta so a paused tab doesn't make the globe jump when it resumes.
    if (animate && group.current) group.current.rotation.y += Math.min(delta, 0.1) * SPIN_SPEED
  })

  return (
    <group ref={group} rotation={SPIN_START}>
      {children}
    </group>
  )
}
