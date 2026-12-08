import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { xyzToLatLon } from '../earth'
import type { GlobeInteraction, GlobeSelection } from '../interaction'
import { createAtmosphereMaterial, createCloudMaterial, createEarthMaterial } from '../shaders'
import { GLOBE_RADIUS, revealProgress, STATIC_TIME } from '../sphere'
import { CLOUDS_URL, EARTH_TEXTURES, WATER_MASK_URL, type TextureSet } from '../textures'

/** Clouds drift slowly over the surface (radians per second, on top of the globe's spin). */
const CLOUD_DRIFT = 0.012
const CLOUD_RADIUS = GLOBE_RADIUS * 1.008
const ATMOSPHERE_RADIUS = GLOBE_RADIUS * 1.075

type ShaderMesh = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>

type EarthSphereProps = {
  segments: number
  textureSet: TextureSet
  clouds: boolean
  animate: boolean
  interaction: GlobeInteraction
  /** Hover or clicks are enabled: the Earth then blocks pointer events for markers behind it. */
  pointerEvents: boolean
  onSelect?: (selection: GlobeSelection) => void
}

/**
 * The textured Earth: NASA day colour, night city lights, an ocean mask for sun glints,
 * an optional cloud layer and a soft additive atmosphere. Suspends while textures load.
 */
export function EarthSphere({
  segments,
  textureSet,
  clouds,
  animate,
  interaction,
  pointerEvents,
  onSelect,
}: EarthSphereProps) {
  const canvas = useThree((state) => state.gl.domElement)
  const urls = EARTH_TEXTURES[textureSet]
  const [day, night, water, cloudMap] = useLoader(
    THREE.TextureLoader,
    clouds ? [urls.day, urls.night, WATER_MASK_URL, CLOUDS_URL] : [urls.day, urls.night, WATER_MASK_URL],
  )

  const earth = useRef<ShaderMesh>(null)
  const cloudLayer = useRef<ShaderMesh>(null)
  const atmosphere = useRef<ShaderMesh>(null)

  const earthMaterial = useMemo(() => createEarthMaterial({ day, night, water }), [day, night, water])
  const cloudMaterial = useMemo(() => (cloudMap ? createCloudMaterial(cloudMap) : null), [cloudMap])
  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(), [])

  useEffect(() => () => earthMaterial.dispose(), [earthMaterial])
  useEffect(() => () => cloudMaterial?.dispose(), [cloudMaterial])
  useEffect(() => () => atmosphereMaterial.dispose(), [atmosphereMaterial])

  useFrame(({ clock }) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    const reveal = animate ? revealProgress(time, 0, 1.3) : 1

    if (earth.current) {
      earth.current.material.uniforms.uReveal.value = reveal
      earth.current.scale.setScalar(0.94 + 0.06 * reveal)
    }
    if (cloudLayer.current) {
      cloudLayer.current.material.uniforms.uOpacity.value = 0.75 * (animate ? revealProgress(time, 0.4, 1.4) : 1)
      cloudLayer.current.rotation.y = time * CLOUD_DRIFT
    }
    if (atmosphere.current) atmosphere.current.material.uniforms.uIntensity.value = 0.62 * reveal
  })

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    interaction.setOverEarth(true, canvas)
  }

  const handleOut = () => {
    interaction.setOverEarth(false, canvas)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onSelect || !earth.current) return
    event.stopPropagation()
    // The hit point in the globe's own coordinates gives the real latitude/longitude.
    const local = earth.current.worldToLocal(event.point.clone())
    const { lat, lon } = xyzToLatLon(local.x, local.y, local.z)
    onSelect({ destination: null, lat, lon, clientX: event.nativeEvent.clientX, clientY: event.nativeEvent.clientY })
  }

  return (
    <group>
      <mesh
        ref={earth}
        material={earthMaterial}
        onPointerOver={pointerEvents ? handleOver : undefined}
        onPointerMove={pointerEvents ? stopPropagation : undefined}
        onPointerOut={pointerEvents ? handleOut : undefined}
        onClick={onSelect ? handleClick : undefined}
      >
        <sphereGeometry args={[GLOBE_RADIUS, segments, segments / 2]} />
      </mesh>
      {cloudMaterial && (
        <mesh ref={cloudLayer} material={cloudMaterial}>
          <sphereGeometry args={[CLOUD_RADIUS, segments, segments / 2]} />
        </mesh>
      )}
      <mesh ref={atmosphere} material={atmosphereMaterial}>
        <sphereGeometry args={[ATMOSPHERE_RADIUS, 64, 32]} />
      </mesh>
    </group>
  )
}

function stopPropagation(event: ThreeEvent<PointerEvent>) {
  event.stopPropagation()
}
