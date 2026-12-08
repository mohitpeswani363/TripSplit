import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { useInView } from '@/hooks/useInView'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { cn } from '@/lib/cn'
import { isWebGLAvailable } from '@/lib/webgl'
import type { Destination } from './destinations'
import { GlobeFallback } from './GlobeFallback'
import type { GlobeFocus, GlobeFocusEvent, GlobeSelection } from './interaction'
import { getGlobeQuality, type GlobeVariant } from './quality'

const GlobeCanvas = lazy(() => import('./GlobeCanvas'))

type GlobeProps = {
  variant?: GlobeVariant
  className?: string
  /** Classes for the still-image layer, e.g. to line it up with the shifted hero globe. */
  fallbackClassName?: string
  /** Show the hovered destination's name in a corner caption (used when the globe isn't clickable). */
  showCaption?: boolean
  captionClassName?: string
  /** Makes the Earth and its markers clickable (landing hero only). */
  onSelect?: (selection: GlobeSelection) => void
  /** Place to dive into; null returns to the resting view. */
  focus?: GlobeFocus | null
  onFocusEvent?: (event: GlobeFocusEvent) => void
  /** Stop rendering entirely, e.g. while the map explorer covers the globe. */
  paused?: boolean
}

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

type LabelState = { destination: Destination | null; visible: boolean }

/**
 * The public globe component. It:
 * 1. shows a lightweight SVG poster immediately,
 * 2. waits until the globe is near the screen and the browser is idle,
 * 3. then lazy-loads the WebGL Earth and cross-fades to it once its textures are drawn,
 * 4. pauses rendering while off-screen, and falls back to the poster if WebGL is missing or fails.
 */
export function Globe({
  variant = 'hero',
  className,
  fallbackClassName,
  showCaption = false,
  captionClassName,
  onSelect,
  focus = null,
  onFocusEvent,
  paused = false,
}: GlobeProps) {
  const reducedMotion = usePrefersReducedMotion()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [setContainer, inView] = useInView<HTMLDivElement>({ rootMargin: '200px' })
  const [webGL] = useState(isWebGLAvailable)
  const [shouldLoad, setShouldLoad] = useState(false)
  const [canvasReady, setCanvasReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [label, setLabel] = useState<LabelState>({ destination: null, visible: false })
  const labelElement = useRef<HTMLDivElement>(null)

  const quality = useMemo(() => getGlobeQuality({ variant, isMobile, reducedMotion }), [variant, isMobile, reducedMotion])

  useEffect(() => {
    if (!inView || shouldLoad || !webGL) return
    const idleWindow = window as IdleWindow
    if (idleWindow.requestIdleCallback) {
      const id = idleWindow.requestIdleCallback(() => setShouldLoad(true), { timeout: 1200 })
      return () => idleWindow.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => setShouldLoad(true), 150)
    return () => window.clearTimeout(id)
  }, [inView, shouldLoad, webGL])

  // Keep the last destination's text while the label fades out.
  const handleHover = useCallback((destination: Destination | null) => {
    setLabel((previous) => (destination ? { destination, visible: true } : { ...previous, visible: false }))
  }, [])
  const handleReady = useCallback(() => setCanvasReady(true), [])
  // Called by the 3D scene each frame while hovering: a style write on our own element only.
  const moveLabel = useCallback((x: number, y: number, flip: boolean) => {
    const element = labelElement.current
    if (!element) return
    const side = flip ? 'calc(-100% - 18px)' : '18px'
    element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(${side}, -50%)`
  }, [])

  const show3D = webGL && shouldLoad && !failed
  const posterVisible = !show3D || !canvasReady
  const frameloop = paused ? 'never' : !quality.animate ? 'demand' : inView ? 'always' : 'never'
  const floatingLabel = Boolean(onSelect) && quality.hover

  return (
    <div
      ref={setContainer}
      className={cn(!/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', className)}
      role="img"
      aria-label={
        onSelect
          ? 'Interactive Earth with illustrative travel routes between destinations'
          : 'Illustration: the Earth with glowing travel routes connecting destinations'
      }
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-1000',
          posterVisible ? 'opacity-100' : 'opacity-0',
          fallbackClassName,
        )}
      >
        <GlobeFallback cameraDistance={quality.cameraDistance} />
      </div>

      {show3D && (
        <div className="absolute inset-0">
          <ErrorBoundary fallback={null} onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <GlobeCanvas
                quality={quality}
                frameloop={frameloop}
                focus={focus}
                onLabelMove={floatingLabel ? moveLabel : undefined}
                onHover={handleHover}
                onSelect={onSelect}
                onFocusEvent={onFocusEvent}
                onReady={handleReady}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {floatingLabel && show3D && (
        // Positioned beside the hovered marker by the 3D scene (transform writes only).
        <div ref={labelElement} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 will-change-transform">
          <div
            className={cn(
              'min-w-44 rounded-lg border border-white/10 border-l-2 border-l-ember-300/80 bg-void-950/80 px-3.5 py-2.5 shadow-panel backdrop-blur-sm transition-[opacity,translate] duration-300 ease-out',
              label.visible ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
            )}
          >
            <p className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
              {label.destination?.country ?? 'Destination'}
            </p>
            <p className="mt-0.5 font-display text-xl leading-tight text-ink-50">{label.destination?.name}</p>
            <p className="text-xs text-ink-300">{label.destination?.tagline}</p>
            <p className="mt-2 font-mono text-[10px] tracking-[0.14em] text-pulse-200 uppercase">Click to explore →</p>
          </div>
        </div>
      )}

      {showCaption && !onSelect && quality.hover && show3D && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute right-6 bottom-6 min-w-44 border-l border-white/15 pl-3 transition-opacity duration-300',
            captionClassName,
          )}
        >
          <p className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
            {label.visible ? 'Destination' : 'Hover a destination'}
          </p>
          <p className={cn('mt-1 font-display text-xl text-ink-50 transition-opacity', label.visible ? 'opacity-100' : 'opacity-0')}>
            {label.destination?.name ?? '—'}
          </p>
          <p className={cn('text-xs text-ink-300 transition-opacity', label.visible ? 'opacity-100' : 'opacity-0')}>
            {label.destination?.tagline ?? '—'}
          </p>
        </div>
      )}
    </div>
  )
}
