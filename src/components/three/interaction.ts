/** What the user picked on the globe. Screen coordinates let the map reveal start from the click point. */
export type GlobeSelection = {
  /** Index into DESTINATIONS, or null when the user clicked the Earth itself. */
  destination: number | null
  lat: number
  lon: number
  clientX: number
  clientY: number
}

/** Where the camera should dive to. `destination` highlights that marker's routes during the dive. */
export type GlobeFocus = {
  lat: number
  lon: number
  destination: number | null
}

/**
 * Fired once per crossing (never per frame):
 * - reveal:   the dive is far enough in to start showing the map
 * - arrived:  the dive has finished
 * - returned: the camera is back at its resting position
 */
export type GlobeFocusEvent = 'reveal' | 'arrived' | 'returned'

/**
 * Pointer state shared by the scene's components without React re-renders.
 * A tiny mutable store: components read its fields every frame and change it
 * only through these methods (from pointer events, never per frame).
 */
export class GlobeInteraction {
  /** Destination index under the pointer, or -1. */
  hovered = -1
  /** Destination being dived to, or -1. */
  focused = -1
  /** Pointer is over the Earth itself. */
  overEarth = false
  /** The globe accepts clicks (only the landing hero). */
  selectable = false

  configure(selectable: boolean, focused: number) {
    this.selectable = selectable
    this.focused = focused
  }

  /** Destination whose routes should glow: the hovered one, otherwise the one being dived to. */
  get emphasised(): number {
    return this.hovered >= 0 ? this.hovered : this.focused
  }

  setHovered(index: number, canvas: HTMLElement) {
    this.hovered = index
    this.syncCursor(canvas)
  }

  setOverEarth(over: boolean, canvas: HTMLElement) {
    this.overEarth = over
    this.syncCursor(canvas)
  }

  resetCursor(canvas: HTMLElement) {
    canvas.style.cursor = ''
  }

  /** Pointer cursor over markers, and over the Earth when it is clickable. */
  private syncCursor(canvas: HTMLElement) {
    const wanted = this.hovered >= 0 || (this.selectable && this.overEarth) ? 'pointer' : ''
    if (canvas.style.cursor !== wanted) canvas.style.cursor = wanted
  }
}
