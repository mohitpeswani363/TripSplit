import { Canvas, type ThreeEvent } from '@react-three/fiber'
import type { Destination } from './destinations'
import type { GlobeQuality } from './quality'
import { CameraRig } from './scene/CameraRig'
import { CoreSphere } from './scene/CoreSphere'
import { DestinationNodes } from './scene/DestinationNodes'
import { GlobeSpin } from './scene/GlobeSpin'
import { OrbitalRoutes } from './scene/OrbitalRoutes'
import { OrbitDust } from './scene/OrbitDust'
import { OrbitRings } from './scene/OrbitRings'
import { ParticleGlobe } from './scene/ParticleGlobe'
import { GLOBE_TILT } from './sphere'

export type GlobeCanvasProps = {
  quality: GlobeQuality
  frameloop: 'always' | 'demand' | 'never'
  onHover?: (destination: Destination | null) => void
  onReady?: () => void
}

const stopEvent = (event: ThreeEvent<PointerEvent>) => event.stopPropagation()

/**
 * The WebGL scene. Default export so it can be lazy-loaded: three.js and
 * React Three Fiber only download when a globe is actually shown.
 */
export default function GlobeCanvas({ quality, frameloop, onHover, onReady }: GlobeCanvasProps) {
  return (
    <Canvas
      dpr={quality.dpr}
      frameloop={frameloop}
      flat
      camera={{ position: [0, 0, quality.cameraDistance], fov: 40, near: 0.1, far: 60 }}
      gl={{ antialias: quality.antialias, alpha: true, powerPreference: 'high-performance' }}
      onCreated={() => onReady?.()}
    >
      <CameraRig interactive={quality.interactive} baseDistance={quality.cameraDistance} offsetRatio={quality.offsetRatio}>
        <group rotation={GLOBE_TILT}>
          <CoreSphere animate={quality.animate} />
          <GlobeSpin animate={quality.animate}>
            <ParticleGlobe count={quality.globePoints} animate={quality.animate} />
            <OrbitalRoutes count={quality.routes} animate={quality.animate} />
            <DestinationNodes
              routeCount={quality.routes}
              interactive={quality.interactive}
              animate={quality.animate}
              onHover={onHover}
            />
          </GlobeSpin>
          <OrbitRings count={quality.rings} travellers={quality.travellersPerRing} animate={quality.animate} />
          {quality.dustPoints > 0 && (
            <OrbitDust count={quality.dustPoints} radius={quality.dustRadius} animate={quality.animate} />
          )}
          {quality.interactive && (
            // Invisible sphere that blocks hover on nodes behind the globe.
            <mesh onPointerOver={stopEvent} onPointerMove={stopEvent}>
              <sphereGeometry args={[1.44, 24, 24]} />
              <meshBasicMaterial colorWrite={false} depthWrite={false} />
            </mesh>
          )}
        </group>
      </CameraRig>
    </Canvas>
  )
}
