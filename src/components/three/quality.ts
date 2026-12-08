/** hero = landing hero (full-bleed, largest); compact = dashboard, auth panel and closing CTA. */
export type GlobeVariant = 'hero' | 'compact'

export type GlobeQuality = {
  globePoints: number
  dustPoints: number
  /** Inner and outer radius of the orbiting dust ring (world units; the globe radius is 1.5). */
  dustRadius: [number, number]
  routes: number
  rings: number
  travellersPerRing: number
  dpr: [number, number]
  antialias: boolean
  /** Camera distance for a square-or-wider canvas. Narrow canvases move the camera back further. */
  cameraDistance: number
  /** Shifts the globe right by this fraction of the canvas width (wide canvases only). */
  offsetRatio: number
  /** Continuous animation. False for prefers-reduced-motion: renders a single still frame. */
  animate: boolean
  /** Mouse parallax and destination hover. */
  interactive: boolean
}

type QualityInput = {
  variant: GlobeVariant
  isMobile: boolean
  reducedMotion: boolean
}

const PRESETS: Record<GlobeVariant, Record<'desktop' | 'mobile', GlobeQuality>> = {
  hero: {
    desktop: {
      globePoints: 9000,
      dustPoints: 1400,
      dustRadius: [2.1, 3.7],
      routes: 7,
      rings: 3,
      travellersPerRing: 2,
      dpr: [1, 1.75],
      antialias: true,
      cameraDistance: 5.2,
      offsetRatio: 0.2,
      animate: true,
      interactive: true,
    },
    mobile: {
      globePoints: 3200,
      dustPoints: 350,
      dustRadius: [2, 3],
      routes: 4,
      rings: 2,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: false,
      cameraDistance: 5.2,
      offsetRatio: 0,
      animate: true,
      interactive: false,
    },
  },
  compact: {
    desktop: {
      globePoints: 4200,
      dustPoints: 500,
      dustRadius: [1.9, 2.6],
      routes: 4,
      rings: 2,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: true,
      cameraDistance: 6.4,
      offsetRatio: 0,
      animate: true,
      interactive: true,
    },
    mobile: {
      globePoints: 2200,
      dustPoints: 0,
      dustRadius: [1.9, 2.5],
      routes: 3,
      rings: 1,
      travellersPerRing: 1,
      dpr: [1, 1.5],
      antialias: false,
      cameraDistance: 6.4,
      offsetRatio: 0,
      animate: true,
      interactive: false,
    },
  },
}

/** Chooses particle counts and render settings per device so animation stays smooth. */
export function getGlobeQuality({ variant, isMobile, reducedMotion }: QualityInput): GlobeQuality {
  const base = PRESETS[variant][isMobile ? 'mobile' : 'desktop']
  return reducedMotion ? { ...base, animate: false, interactive: false } : base
}
