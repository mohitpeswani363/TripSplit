import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { countRoutesFor, DESTINATIONS, ROUTES, type Destination } from '../destinations'
import { COLORS, getGlowTexture, latLonToVector3 } from '../geometry'
import type { GlobeInteraction, GlobeSelection } from '../interaction'
import { GLOBE_RADIUS, revealProgress, smoothstep, STATIC_TIME } from '../sphere'

/** Markers sit just above the cloud layer. */
const NODE_RADIUS = GLOBE_RADIUS * 1.014
const HOVER_SCALE = 1.45
/** Exponential damping rate: higher is snappier. Gentle enough that nothing "pops". */
const EASE_RATE = 6
/** Grace period before a hover ends, so the edge of the hit area never flickers. */
const LEAVE_GRACE_MS = 120
/** Labels flip to the left of the marker when closer than this to the right edge (px). */
const LABEL_FLIP_MARGIN = 260

type DestinationNodesProps = {
  routeCount: number
  /** Hover label, glow and route highlight (desktop pointers). */
  hover: boolean
  animate: boolean
  interaction: GlobeInteraction
  /** Called every frame while a marker is hovered, with its position in canvas pixels. */
  onLabelMove?: (x: number, y: number, flip: boolean) => void
  onHover?: (destination: Destination | null) => void
  onSelect?: (selection: GlobeSelection) => void
}

type NodeParts = {
  group: THREE.Group | null
  dot: THREE.MeshBasicMaterial | null
  halo: THREE.SpriteMaterial | null
}

const worldPosition = new THREE.Vector3()

/** Glowing destination markers. Hover brightens, grows and labels them; click/tap selects them. */
export function DestinationNodes({
  routeCount,
  hover,
  animate,
  interaction,
  onLabelMove,
  onHover,
  onSelect,
}: DestinationNodesProps) {
  const canvas = useThree((state) => state.gl.domElement)
  const parts = useRef<NodeParts[]>([])
  const facing = useRef<number[]>([])
  const leaveTimer = useRef<number | undefined>(undefined)
  const glow = useMemo(() => getGlowTexture(), [])

  const nodes = useMemo(() => {
    const featured = ROUTES[0]
    return DESTINATIONS.map((destination, index) => ({
      destination,
      index,
      position: latLonToVector3(destination.lat, destination.lon, NODE_RADIUS),
      color: index === featured.from || index === featured.to ? COLORS.ember : COLORS.pulse200,
    })).filter((node) => countRoutesFor(node.index, routeCount) > 0)
  }, [routeCount])

  useEffect(
    () => () => {
      window.clearTimeout(leaveTimer.current)
      interaction.resetCursor(canvas)
    },
    [canvas, interaction],
  )

  const release = (index: number) => {
    if (interaction.hovered !== index) return
    interaction.setHovered(-1, canvas)
    onHover?.(null)
  }

  useFrame((state, delta) => {
    const time = animate ? state.clock.elapsedTime : STATIC_TIME
    const dt = Math.min(delta, 0.1)
    const emphasised = interaction.emphasised

    for (let i = 0; i < nodes.length; i++) {
      const { group, dot, halo } = parts.current[i] ?? {}
      if (!group || !dot || !halo) continue
      const node = nodes[i]
      const reveal = animate ? revealProgress(time, 0.9 + i * 0.08, 0.8) : 1

      // Nodes on the far side of the globe fade out and cannot stay hovered.
      group.getWorldPosition(worldPosition)
      const front = smoothstep(-0.25, 0.45, worldPosition.z / GLOBE_RADIUS)
      facing.current[i] = front
      if (interaction.hovered === node.index && front < 0.3) release(node.index)

      const isEmphasised = emphasised === node.index
      const pulse = animate ? 1 + Math.sin(time * 1.6 + i) * 0.08 : 1
      const targetScale = (isEmphasised ? HOVER_SCALE : pulse) * reveal
      const targetHalo = (isEmphasised ? 1 : 0.55) * (0.15 + 0.85 * front) * reveal
      if (animate) {
        group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, targetScale, EASE_RATE, dt))
        halo.opacity = THREE.MathUtils.damp(halo.opacity, targetHalo, EASE_RATE, dt)
      } else {
        group.scale.setScalar(targetScale)
        halo.opacity = targetHalo
      }
      dot.opacity = (0.2 + 0.8 * front) * reveal
    }

    // Keep the DOM label pinned beside the hovered marker (no React state per frame).
    const hoveredIndex = nodes.findIndex((node) => node.index === interaction.hovered)
    const group = parts.current[hoveredIndex]?.group
    if (onLabelMove && group) {
      group.getWorldPosition(worldPosition).project(state.camera)
      const x = ((worldPosition.x + 1) / 2) * state.size.width
      const y = ((1 - worldPosition.y) / 2) * state.size.height
      onLabelMove(x, y, x > state.size.width - LABEL_FLIP_MARGIN)
    }
  })

  const handleOver = (i: number, index: number, destination: Destination) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    if ((facing.current[i] ?? 0) < 0.4) return
    window.clearTimeout(leaveTimer.current)
    if (interaction.hovered === index) return
    interaction.setHovered(index, canvas)
    onHover?.(destination)
  }

  const handleOut = (index: number) => () => {
    if (interaction.hovered !== index) return
    window.clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => release(index), LEAVE_GRACE_MS)
  }

  const handleClick = (i: number, index: number, destination: Destination) => (event: ThreeEvent<MouseEvent>) => {
    if (!onSelect || (facing.current[i] ?? 0) < 0.3) return
    event.stopPropagation()
    onSelect({
      destination: index,
      lat: destination.lat,
      lon: destination.lon,
      clientX: event.nativeEvent.clientX,
      clientY: event.nativeEvent.clientY,
    })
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
            <sphereGeometry args={[0.03, 12, 12]} />
            <meshBasicMaterial
              ref={(dot: THREE.MeshBasicMaterial | null) => {
                parts.current[i] = { ...parts.current[i], dot }
              }}
              color={node.color}
              transparent
              opacity={0}
            />
          </mesh>
          <sprite scale={[0.32, 0.32, 1]}>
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
          {(hover || onSelect) && (
            // Invisible, larger hit area so small nodes are easy to hover and tap.
            <mesh
              onPointerOver={hover ? handleOver(i, node.index, node.destination) : undefined}
              onPointerOut={hover ? handleOut(node.index) : undefined}
              onClick={onSelect ? handleClick(i, node.index, node.destination) : undefined}
            >
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshBasicMaterial colorWrite={false} depthWrite={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}
