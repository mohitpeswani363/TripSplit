import type { TextureSet } from './textures'

/** hero = landing hero (full-bleed, largest); compact = dashboard, auth panel and closing CTA. */
export type GlobeVariant = 'hero' | 'compact'

export type GlobeQuality = {
  /** Fibonacci samples tested against the land mask; roughly 29% become land particles. */
  landSamples: number
  dustPoints: number
  /** Inner and outer radius of the orbiting dust ring (world units; the globe radius is 1.5). */
  dustRadius: [number, number]
  /** Route arcs drawn; each one also carries a small plane. */
  routes: number
  /** Extra planes cruising round the globe on their own great-circle lanes. */
  flightLanes: number
  rings: number
  travellersPerRing: number
  dpr: [number, number]
  antialias: boolean
  /** Sphere segments for the Earth mesh (height segments are half of this). */
  earthSegments: number
  textureSet: TextureSet
  clouds: boolean
  /** Camera distance for a square-or-wider canvas. Narrow canvases move the camera back further. */
  cameraDistance: number
  /** Shifts the globe right by this fraction of the canvas width (wide canvases only). */
  offsetRatio: number
  /** Continuous animation. False for prefers-reduced-motion: renders a single still frame. */
  animate: boolean
  /** Destination hover (label, glow, route highlight). Desktop pointers only. */
  hover: boolean
  /** Gentle mouse parallax. Desktop pointers only. */
  parallax: boolean
}

type QualityInput = {
  variant: GlobeVariant
  isMobile: boolean
  reducedMotion: boolean
}

const PRESETS: Record<GlobeVariant, Record<'desktop' | 'mobile', GlobeQuality>> = {
  hero: {
    desktop: {
      landSamples: 14000,
      dustPoints: 1400,
      dustRadius: [2.1, 3.7],
      routes: 7,
      flightLanes: 5,
      rings: 3,
      travellersPerRing: 2,
      dpr: [1, 1.75],
      antialias: true,
      earthSegments: 128,
      textureSet: '2k',
      clouds: true,
      cameraDistance: 6.3,
      offsetRatio: 0.2,
      animate: true,
      hover: true,
      parallax: true,
    },
    mobile: {
      landSamples: 5000,
      dustPoints: 350,
      dustRadius: [2, 3],
      routes: 4,
      flightLanes: 3,
      rings: 2,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: false,
      earthSegments: 64,
      textureSet: '1k',
      clouds: false,
      cameraDistance: 6.0,
      offsetRatio: 0,
      animate: true,
      hover: false,
      parallax: false,
    },
  },
  compact: {
    desktop: {
      landSamples: 7000,
      dustPoints: 500,
      dustRadius: [1.9, 2.6],
      routes: 4,
      flightLanes: 3,
      rings: 2,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: true,
      earthSegments: 96,
      textureSet: '1k',
      clouds: true,
      cameraDistance: 7.0,
      offsetRatio: 0,
      animate: true,
      hover: true,
      parallax: true,
    },
    mobile: {
      landSamples: 4000,
      dustPoints: 0,
      dustRadius: [1.9, 2.5],
      routes: 3,
      flightLanes: 2,
      rings: 1,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: false,
      earthSegments: 64,
      textureSet: '1k',
      clouds: false,
      cameraDistance: 7.0,
      offsetRatio: 0,
      animate: true,
      hover: false,
      parallax: false,
    },
  },
}

/** Chooses particle counts and render settings per device so animation stays smooth. */
export function getGlobeQuality({ variant, isMobile, reducedMotion }: QualityInput): GlobeQuality {
  const base = PRESETS[variant][isMobile ? 'mobile' : 'desktop']
  // Reduced motion: one still frame, no hover effects or parallax. Clicks still work.
  return reducedMotion ? { ...base, animate: false, hover: false, parallax: false } : base
}
