import { Map as MapIcon } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary'
import { Globe } from '@/components/three/Globe'
import type { GlobeFocus, GlobeFocusEvent, GlobeSelection } from '@/components/three/interaction'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { FEATURED_TARGET, targetFromSelection, type ExplorerTarget } from './geo'
import type { ExplorerExitMode } from './MapExplorer'

/** One import for both the lazy component and the early "start downloading now" call. */
const loadMapExplorer = () => import('./MapExplorer')
const MapExplorer = lazy(loadMapExplorer)

/** If the globe never reports the dive (e.g. WebGL failed mid-way), open the map anyway. */
const DIVE_TIMEOUT_MS = 1600

type Phase = 'idle' | 'diving' | 'open' | 'returning'

type HeroGlobeExplorerProps = {
  className?: string
  fallbackClassName?: string
}

/**
 * The landing hero's interactive Earth. Clicking the Earth or a destination dives the
 * camera in, then a circular reveal opens the map explorer from the click point.
 * "Back to Earth" closes the map and the camera eases back out.
 */
export function HeroGlobeExplorer({ className, fallbackClassName }: HeroGlobeExplorerProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [phase, setPhase] = useState<Phase>('idle')
  const [target, setTarget] = useState<ExplorerTarget | null>(null)
  const [origin, setOrigin] = useState({ x: 0, y: 0 })
  const [focus, setFocus] = useState<GlobeFocus | null>(null)
  const [paused, setPaused] = useState(false)

  const openExplorer = useCallback((next: ExplorerTarget, point: { x: number; y: number }, dive: boolean) => {
    void loadMapExplorer() // download Leaflet while the camera is still moving
    setTarget(next)
    setOrigin(point)
    if (dive) {
      setFocus({ lat: next.lat, lon: next.lon, destination: next.destination })
      setPhase('diving')
    } else {
      setPhase('open')
    }
  }, [])

  const handleSelect = useCallback(
    (selection: GlobeSelection) => {
      if (phase === 'diving' || phase === 'open') return
      openExplorer(targetFromSelection(selection), { x: selection.clientX, y: selection.clientY }, true)
    },
    [phase, openExplorer],
  )

  const handleExploreClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    openExplorer(FEATURED_TARGET, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, false)
  }

  const handleFocusEvent = useCallback((event: GlobeFocusEvent) => {
    if (event === 'reveal') setPhase((current) => (current === 'diving' ? 'open' : current))
    if (event === 'returned') setPhase((current) => (current === 'returning' ? 'idle' : current))
  }, [])

  useEffect(() => {
    if (phase !== 'diving') return
    const id = window.setTimeout(() => setPhase('open'), DIVE_TIMEOUT_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  const handleOpened = useCallback(() => setPaused(true), [])

  const handleExit = useCallback(
    (_mode: ExplorerExitMode) => {
      setPaused(false)
      setTarget(null)
      // If the camera dived in, ease it back out; the globe reports 'returned' when it is home.
      setPhase(focus ? 'returning' : 'idle')
      setFocus(null)
    },
    [focus],
  )

  return (
    <>
      <Globe
        variant="hero"
        className={className}
        fallbackClassName={fallbackClassName}
        onSelect={handleSelect}
        focus={focus}
        onFocusEvent={handleFocusEvent}
        paused={paused}
      />

      <div className="absolute right-5 bottom-6 z-10 flex flex-col items-end gap-2 sm:right-8 lg:right-14 lg:bottom-12">
        <p className="font-mono text-[10px] tracking-[0.2em] text-ink-400 uppercase">
          <span className="hidden lg:inline">Click the Earth or a destination</span>
          <span className="lg:hidden">Tap the Earth to explore</span>
        </p>
        <button type="button" onClick={handleExploreClick} className={buttonClasses({ variant: 'glow', size: 'sm' })}>
          <MapIcon className="size-4" aria-hidden />
          Explore the map
        </button>
      </div>

      {phase === 'open' &&
        target &&
        createPortal(
          <ErrorBoundary fallback={<ExplorerError onBack={() => handleExit('back')} />}>
            <Suspense fallback={<ExplorerLoading />}>
              <MapExplorer
                target={target}
                origin={origin}
                reducedMotion={reducedMotion}
                onOpened={handleOpened}
                onExit={handleExit}
              />
            </Suspense>
          </ErrorBoundary>,
          document.body,
        )}
    </>
  )
}

function ExplorerLoading() {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-void-950/85" role="status">
      <p className="font-mono text-xs tracking-[0.2em] text-ink-300 uppercase">Loading map…</p>
    </div>
  )
}

function ExplorerError({ onBack }: { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-void-950/90 p-5" role="alertdialog" aria-modal="true" aria-labelledby="explorer-error-title">
      <div className="max-w-sm rounded-xl border border-white/10 bg-void-900 p-6 text-center shadow-panel">
        <h2 id="explorer-error-title" className="font-display text-3xl text-ink-50">
          The map couldn&apos;t load
        </h2>
        <p className="mt-2 text-sm text-ink-300">Check your connection and try again in a moment.</p>
        <button type="button" onClick={onBack} className={buttonClasses({ variant: 'glow', size: 'md' }, 'mt-5')}>
          Back to Earth
        </button>
      </div>
    </div>
  )
}
