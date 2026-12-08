import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'

type CameraRigProps = {
  interactive: boolean
  baseDistance: number
  offsetRatio: number
  children: ReactNode
}

/**
 * Frames the scene for the canvas shape and adds gentle mouse parallax.
 * - Narrow canvases (phones) move the camera back so the globe fits the width.
 * - Wide canvases shift the globe right so the hero text has room on the left.
 */
export function CameraRig({ interactive, baseDistance, offsetRatio, children }: CameraRigProps) {
  const stage = useRef<THREE.Group>(null)
  const parallax = useRef<THREE.Group>(null)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || size.height === 0) return
    const aspect = size.width / size.height
    const distance = Math.max(baseDistance, (baseDistance * 0.98) / aspect)
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()

    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distance
    const visibleWidth = visibleHeight * aspect
    if (stage.current) stage.current.position.x = aspect > 1.25 ? visibleWidth * offsetRatio : 0
    invalidate()
  }, [camera, size.width, size.height, baseDistance, offsetRatio, invalidate])

  useFrame(({ pointer }, delta) => {
    if (!interactive || !parallax.current) return
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 2.5)
    parallax.current.rotation.y = THREE.MathUtils.lerp(parallax.current.rotation.y, pointer.x * 0.16, ease)
    parallax.current.rotation.x = THREE.MathUtils.lerp(parallax.current.rotation.x, -pointer.y * 0.1, ease)
  })

  return (
    <group ref={stage}>
      <group ref={parallax}>{children}</group>
    </group>
  )
}
