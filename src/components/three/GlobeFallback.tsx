import { useId } from 'react'
import { cn } from '@/lib/cn'
import { DESTINATIONS, ROUTES } from './destinations'
import { fibonacciSphere, GLOBE_TILT, INITIAL_SPIN, latLonToXYZ, regionField, smoothstep } from './sphere'

/** Same scale as the 3D scene: globe radius 1.5 ↔ 158 SVG units. */
const SCALE = 158 / 1.5

type PosterPoint = { x: number; y: number; z: number }

/** Applies the same spin (Y) and tilt (X) as the 3D globe, then projects to SVG coordinates. */
function project([x, y, z]: [number, number, number]): PosterPoint {
  const cosY = Math.cos(INITIAL_SPIN)
  const sinY = Math.sin(INITIAL_SPIN)
  const x1 = x * cosY + z * sinY
  const z1 = -x * sinY + z * cosY
  const tilt = GLOBE_TILT[0]
  const y2 = y * Math.cos(tilt) - z1 * Math.sin(tilt)
  const z2 = y * Math.sin(tilt) + z1 * Math.cos(tilt)
  return { x: x1 * SCALE, y: -y2 * SCALE, z: z2 / 1.5 }
}

function buildDots() {
  const raw = fibonacciSphere(900, 1.5)
  const dots: { x: number; y: number; r: number; o: number }[] = []
  for (let i = 0; i < 900; i++) {
    const source: [number, number, number] = [raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2]]
    const point = project(source)
    if (point.z < -0.05) continue
    const region = smoothstep(0.05, 0.6, regionField(source[0] / 1.5, source[1] / 1.5, source[2] / 1.5))
    dots.push({
      x: point.x,
      y: point.y,
      r: 0.55 + region * 0.85,
      o: (0.12 + region * 0.7) * (0.3 + 0.7 * point.z),
    })
  }
  return dots
}

const DOTS = buildDots()
const FEATURED = ROUTES[0]
const NODES = DESTINATIONS.map((destination, index) => ({
  ...project(latLonToXYZ(destination.lat, destination.lon, 1.5)),
  featured: index === FEATURED.from || index === FEATURED.to,
})).filter((node) => node.z > 0.1)

type GlobeFallbackProps = {
  className?: string
  /** The 3D camera distance, so the poster's globe is the same size as the 3D Earth. */
  cameraDistance?: number
}

/** Vertical field of view of the 3D camera (degrees), used to size the poster like the 3D scene. */
const CAMERA_FOV = 40

/**
 * Lightweight still image of the globe (pure SVG, no WebGL). Shown while the
 * 3D scene loads, when WebGL is unavailable, or if the 3D scene fails.
 */
export function GlobeFallback({ className, cameraDistance = 5.2 }: GlobeFallbackProps) {
  const id = useId()
  // Globe radius as a fraction of the visible height, matching the perspective camera.
  const visibleHeight = 2 * Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180) * cameraDistance
  const half = (158 / (1.5 / visibleHeight)) / 2
  return (
    <svg
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn('h-full w-full', className)}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0%" stopColor="#548BFF" stopOpacity="0.32" />
          <stop offset="45%" stopColor="#315BFF" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#315BFF" stopOpacity="0" />
        </radialGradient>
        {/* Ocean sphere lit from the upper left, like the 3D Earth's fixed sun. */}
        <radialGradient id={`${id}-ocean`} cx="38%" cy="34%" r="75%">
          <stop offset="0%" stopColor="#1B3F94" />
          <stop offset="55%" stopColor="#0C1F52" />
          <stop offset="100%" stopColor="#050A1F" />
        </radialGradient>
      </defs>

      <circle r="200" fill={`url(#${id}-halo)`} />
      <g fill="none" strokeWidth="1">
        <ellipse rx="216" ry="44" transform="rotate(-9)" stroke="#82C4FF" strokeOpacity="0.28" />
        <ellipse rx="255" ry="66" transform="rotate(14)" stroke="#7955F4" strokeOpacity="0.22" strokeDasharray="2 5" />
      </g>
      <circle r="158" fill={`url(#${id}-ocean)`} />
      <circle r="159" fill="none" stroke="#82C4FF" strokeOpacity="0.45" strokeWidth="2" />
      <g fill="#548BFF">
        {DOTS.map((dot, i) => (
          <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fillOpacity={dot.o} />
        ))}
      </g>
      {NODES.map((node, i) => (
        <g key={i} transform={`translate(${node.x} ${node.y})`}>
          <circle r="7" fill={node.featured ? '#F5A641' : '#82C4FF'} fillOpacity="0.18" />
          <circle r="2.6" fill={node.featured ? '#FFC574' : '#DCE8FF'} />
        </g>
      ))}
    </svg>
  )
}
