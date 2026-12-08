import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { useInView } from '@/hooks/useInView'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { cn } from '@/lib/cn'
import { isWebGLAvailable } from '@/lib/webgl'
import type { Destination } from './destinations'
import { GlobeFallback } from './GlobeFallback'
import { getGlobeQuality, type GlobeVariant } from './quality'

const GlobeCanvas = lazy(() => import('./GlobeCanvas'))

type GlobeProps = {
  variant?: GlobeVariant
  className?: string
  /** Classes for the still-image layer, e.g. to line it up with the shifted hero globe. */
  fallbackClassName?: string
  /** Show the hovered destination's name (desktop hero only). */
  showCaption?: boolean
  captionClassName?: string
}

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

/**
 * The public globe component. It:
 * 1. shows a lightweight SVG poster immediately,
 * 2. waits until the globe is near the screen and the browser is idle,
 * 3. then lazy-loads the WebGL scene and cross-fades to it,
 * 4. pauses rendering while off-screen, and falls back to the poster if WebGL is missing or fails.
 */
export function Globe({ variant = 'hero', className, fallbackClassName, showCaption = false, captionClassName }: GlobeProps) {
  const reducedMotion = usePrefersReducedMotion()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [setContainer, inView] = useInView<HTMLDivElement>({ rootMargin: '200px' })
  const [webGL] = useState(isWebGLAvailable)
  const [shouldLoad, setShouldLoad] = useState(false)
  const [canvasReady, setCanvasReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [hovered, setHovered] = useState<Destination | null>(null)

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

  const show3D = webGL && shouldLoad && !failed
  const posterVisible = !show3D || !canvasReady
  const frameloop = !quality.animate ? 'demand' : inView ? 'always' : 'never'

  return (
    <div
      ref={setContainer}
      className={cn(!/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', className)}
      role="img"
      aria-label="Illustration: a glowing globe with travel routes connecting destinations"
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-1000',
          posterVisible ? 'opacity-100' : 'opacity-0',
          fallbackClassName,
        )}
      >
        <GlobeFallback />
      </div>

      {show3D && (
        <div className="absolute inset-0">
          <ErrorBoundary fallback={null} onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <GlobeCanvas
                quality={quality}
                frameloop={frameloop}
                onHover={setHovered}
                onReady={() => setCanvasReady(true)}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {showCaption && quality.interactive && show3D && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute right-6 bottom-6 min-w-44 border-l border-white/15 pl-3 transition-opacity duration-300',
            captionClassName,
          )}
        >
          <p className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
            {hovered ? 'Destination' : 'Hover a destination'}
          </p>
          <p className={cn('mt-1 font-display text-xl text-ink-50 transition-opacity', hovered ? 'opacity-100' : 'opacity-0')}>
            {hovered?.name ?? '—'}
          </p>
          <p className={cn('text-xs text-ink-300 transition-opacity', hovered ? 'opacity-100' : 'opacity-0')}>
            {hovered?.tagline ?? '—'}
          </p>
        </div>
      )}
    </div>
  )
}
