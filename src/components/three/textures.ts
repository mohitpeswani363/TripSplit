import clouds1k from '@/assets/earth/clouds-1k.png'
import day1k from '@/assets/earth/day-1k.jpg'
import day2k from '@/assets/earth/day-2k.jpg'
import night1k from '@/assets/earth/night-1k.jpg'
import night2k from '@/assets/earth/night-2k.jpg'
import water1k from '@/assets/earth/water-1k.jpg'

/**
 * Earth texture URLs (NASA public-domain imagery; see src/assets/earth/CREDITS.md).
 * Only imported by the lazy 3D chunk, so nothing downloads until a globe is shown.
 */
export type TextureSet = '2k' | '1k'

export const EARTH_TEXTURES: Record<TextureSet, { day: string; night: string }> = {
  '2k': { day: day2k, night: night2k },
  '1k': { day: day1k, night: night1k },
}

/** Ocean = white, land = black. Used for ocean glints and the land-only particle shell. */
export const WATER_MASK_URL = water1k

/** Cloud cover lives in the alpha channel. */
export const CLOUDS_URL = clouds1k
