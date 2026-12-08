import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { COLORS, getGlowTexture } from '../geometry'
import { createCoreMaterial } from '../shaders'
import { revealProgress, STATIC_TIME } from '../sphere'

const BREATH_PERIOD = 6

type CoreSphereProps = {
  animate: boolean
}

/** The glowing heart of the globe: a fresnel-rimmed sphere plus a soft halo that "breathes". */
export function CoreSphere({ animate }: CoreSphereProps) {
  const group = useRef<THREE.Group>(null)
  const halo = useRef<THREE.SpriteMaterial>(null)
  const core = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)
  const material = useMemo(() => createCoreMaterial(), [])
  const glow = useMemo(() => getGlowTexture(), [])

  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    const breath = Math.sin((time / BREATH_PERIOD) * Math.PI * 2)
    const reveal = animate ? revealProgress(time, 0, 1.2) : 1

    const uniforms = core.current?.material.uniforms
    if (uniforms) {
      uniforms.uTime.value = time
      uniforms.uIntensity.value = (0.9 + breath * 0.12) * reveal
    }
    if (group.current) {
      group.current.position.y = Math.sin(time * 0.6) * 0.035
      group.current.rotation.y = time * 0.08
      group.current.scale.setScalar(0.6 + 0.4 * reveal)
    }
    if (halo.current) halo.current.opacity = (0.3 + breath * 0.06) * reveal
  })

  return (
    <group ref={group}>
      <mesh ref={core} material={material}>
        <sphereGeometry args={[0.52, 48, 48]} />
      </mesh>
      <sprite scale={[3.4, 3.4, 1]}>
        <spriteMaterial
          ref={halo}
          map={glow}
          color={COLORS.pulse400}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  )
}
