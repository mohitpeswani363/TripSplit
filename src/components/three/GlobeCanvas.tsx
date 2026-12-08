import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import type { Destination } from './destinations'
import { GlobeInteraction, type GlobeFocus, type GlobeFocusEvent, type GlobeSelection } from './interaction'
import type { GlobeQuality } from './quality'
import { CameraRig } from './scene/CameraRig'
import { CoreSphere } from './scene/CoreSphere'
import { DestinationNodes } from './scene/DestinationNodes'
import { EarthSphere } from './scene/EarthSphere'
import { FlightLanes } from './scene/FlightLanes'
import { GlobeSpin } from './scene/GlobeSpin'
import { OrbitalRoutes } from './scene/OrbitalRoutes'
import { OrbitDust } from './scene/OrbitDust'
import { OrbitRings } from './scene/OrbitRings'
import { ParticleGlobe } from './scene/ParticleGlobe'
import { SceneReady } from './scene/SceneReady'

export type GlobeCanvasProps = {
  quality: GlobeQuality
  frameloop: 'always' | 'demand' | 'never'
  focus: GlobeFocus | null
  /** Called every frame while a destination is hovered, with its screen position in canvas pixels. */
  onLabelMove?: (x: number, y: number, flip: boolean) => void
  onHover?: (destination: Destination | null) => void
  onSelect?: (selection: GlobeSelection) => void
  onFocusEvent?: (event: GlobeFocusEvent) => void
  onReady?: () => void
}

/**
 * The WebGL scene. Default export so it can be lazy-loaded: three.js, React Three Fiber
 * and the Earth textures only download when a globe is actually shown.
 */
export default function GlobeCanvas({
  quality,
  frameloop,
  focus,
  onLabelMove,
  onHover,
  onSelect,
  onFocusEvent,
  onReady,
}: GlobeCanvasProps) {
  const [interaction] = useState(() => new GlobeInteraction())

  useEffect(() => {
    interaction.configure(Boolean(onSelect), focus?.destination ?? -1)
  }, [interaction, onSelect, focus])

  return (
    <Canvas
      dpr={quality.dpr}
      frameloop={frameloop}
      flat
      camera={{ position: [0, 0, quality.cameraDistance], fov: 40, near: 0.1, far: 60 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: 'high-performance' }}
    >
      <Suspense fallback={null}>
        <CameraRig
          parallax={quality.parallax}
          animate={quality.animate}
          baseDistance={quality.cameraDistance}
          offsetRatio={quality.offsetRatio}
          focus={focus}
          onFocusEvent={onFocusEvent}
        >
          <CoreSphere animate={quality.animate} haloOnly />
          <GlobeSpin animate={quality.animate} focus={focus}>
            <EarthSphere
              segments={quality.earthSegments}
              textureSet={quality.textureSet}
              clouds={quality.clouds}
              animate={quality.animate}
              interaction={interaction}
              pointerEvents={quality.hover || Boolean(onSelect)}
              onSelect={onSelect}
            />
            <ParticleGlobe count={quality.landSamples} animate={quality.animate} />
            <OrbitalRoutes count={quality.routes} animate={quality.animate} interaction={interaction} />
            <FlightLanes count={quality.flightLanes} animate={quality.animate} interaction={interaction} />
            <DestinationNodes
              routeCount={quality.routes}
              hover={quality.hover}
              animate={quality.animate}
              interaction={interaction}
              onLabelMove={onLabelMove}
              onHover={onHover}
              onSelect={onSelect}
            />
          </GlobeSpin>
          <OrbitRings count={quality.rings} travellers={quality.travellersPerRing} animate={quality.animate} />
          {quality.dustPoints > 0 && (
            <OrbitDust count={quality.dustPoints} radius={quality.dustRadius} animate={quality.animate} />
          )}
        </CameraRig>
        <SceneReady onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
