import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { countRoutesFor, DESTINATIONS, ROUTES, type Destination } from '../destinations'
import { COLORS, getGlowTexture, latLonToVector3 } from '../geometry'
import { GLOBE_RADIUS, revealProgress, smoothstep, STATIC_TIME } from '../sphere'

type DestinationNodesProps = {
  routeCount: number
  interactive: boolean
  animate: boolean
  onHover?: (destination: Destination | null) => void
}

type NodeParts = {
  group: THREE.Group | null
  dot: THREE.MeshBasicMaterial | null
  halo: THREE.SpriteMaterial | null
}

const worldPosition = new THREE.Vector3()

/** Glowing destination markers. On desktop they brighten and grow on hover and report the name. */
export function DestinationNodes({ routeCount, interactive, animate, onHover }: DestinationNodesProps) {
  const parts = useRef<NodeParts[]>([])
  const facing = useRef<number[]>([])
  const hovered = useRef(-1)
  const glow = useMemo(() => getGlowTexture(), [])

  const nodes = useMemo(() => {
    const featured = ROUTES[0]
    return DESTINATIONS.map((destination, index) => ({
      destination,
      index,
      position: latLonToVector3(destination.lat, destination.lon, GLOBE_RADIUS * 1.006),
      color: index === featured.from || index === featured.to ? COLORS.ember : COLORS.pulse200,
    })).filter((node) => countRoutesFor(node.index, routeCount) > 0)
  }, [routeCount])

  useEffect(
    () => () => {
      document.body.style.cursor = ''
    },
    [],
  )

  useFrame(({ clock }, delta) => {
    const time = animate ? clock.elapsedTime : STATIC_TIME
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 10)

    for (let i = 0; i < nodes.length; i++) {
      const { group, dot, halo } = parts.current[i] ?? {}
      if (!group || !dot || !halo) continue
      const reveal = animate ? revealProgress(time, 0.9 + i * 0.08, 0.8) : 1

      // Nodes on the far side of the globe fade out and cannot be hovered.
      group.getWorldPosition(worldPosition)
      const front = smoothstep(-0.25, 0.45, worldPosition.z / GLOBE_RADIUS)
      facing.current[i] = front

      const isHovered = hovered.current === i
      const pulse = animate ? 1 + Math.sin(time * 1.6 + i) * 0.08 : 1
      const target = (isHovered ? 1.7 : pulse) * reveal
      group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, target, ease))
      dot.opacity = (0.2 + 0.8 * front) * reveal
      halo.opacity = (isHovered ? 1 : 0.55) * (0.15 + 0.85 * front) * reveal
    }
  })

  const handleOver = (i: number, destination: Destination) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if ((facing.current[i] ?? 0) < 0.4) return
    hovered.current = i
    document.body.style.cursor = 'pointer'
    onHover?.(destination)
  }

  const handleOut = (i: number) => () => {
    if (hovered.current !== i) return
    hovered.current = -1
    document.body.style.cursor = ''
    onHover?.(null)
  }

  return (
    <group>
      {nodes.map((node, i) => (
        <group
          key={node.destination.name}
          position={node.position}
          scale={0}
          ref={(group: THREE.Group | null) => {
            parts.current[i] = { ...parts.current[i], group }
          }}
        >
          <mesh>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshBasicMaterial
              ref={(dot: THREE.MeshBasicMaterial | null) => {
                parts.current[i] = { ...parts.current[i], dot }
              }}
              color={node.color}
              transparent
              opacity={0}
            />
          </mesh>
          <sprite scale={[0.3, 0.3, 1]}>
            <spriteMaterial
              ref={(halo: THREE.SpriteMaterial | null) => {
                parts.current[i] = { ...parts.current[i], halo }
              }}
              map={glow}
              color={node.color}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          {interactive && (
            // Invisible, larger hit area so small nodes are easy to hover.
            <mesh onPointerOver={handleOver(i, node.destination)} onPointerOut={handleOut(i)}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshBasicMaterial colorWrite={false} depthWrite={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}
