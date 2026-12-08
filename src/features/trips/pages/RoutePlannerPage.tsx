import { CircleCheck, MapPinned, Plus, RotateCw, Sparkles } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useBlocker, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Spinner'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { BackLink } from '../components/BackLink'
import { RouteTimeline } from '../components/route/RouteTimeline'
import { useRoutePlanner, type RoutePlanner } from '../hooks/useRoutePlanner'
import { hasLocation, MAX_STOPS } from '../lib/routePlan'
import { toTripErrorMessage } from '../lib/tripErrors'

// Leaflet is only downloaded when the planner opens.
const RouteMap = lazy(() => import('../components/route/RouteMap'))

export function RoutePlannerPage() {
  const { tripId = '' } = useParams()
  const planner = useRoutePlanner(tripId)

  return (
    <div className="space-y-6">
      <BackLink to={`/app/trips/${tripId}`}>{planner.trip ? planner.trip.name : 'Back to trip'}</BackLink>

      {planner.status === 'loading' && <PlannerSkeleton />}

      {planner.status === 'error' && (
        <Alert
          tone="error"
          title="We couldn’t load this route"
          action={
            <Button variant="secondary" size="sm" onClick={planner.reload}>
              <RotateCw className="size-4" aria-hidden />
              Try again
            </Button>
          }
        >
          {toTripErrorMessage(planner.error)}
        </Alert>
      )}

      {planner.notFound && (
        <Card>
          <EmptyState
            icon={MapPinned}
            title="Trip not found"
            description="This trip doesn’t exist, or you’re not one of its members."
            action={
              <ButtonLink to="/app/trips" variant="secondary">
                See your trips
              </ButtonLink>
            }
          />
        </Card>
      )}

      {planner.trip && planner.ready && <PlannerView planner={planner} />}
    </div>
  )
}

function PlannerView({ planner }: { planner: RoutePlanner }) {
  const { route, actions, save, dirty } = planner
  const trip = planner.trip!
  const reducedMotion = usePrefersReducedMotion()
  const [selected, setSelected] = useState<string | null>(null)
  const [picking, setPicking] = useState<string | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)

  // Keys can disappear (stop removed, newer route loaded, or new stops getting ids after saving).
  const selectedKey = selected && route.some((stop) => stop.key === selected) ? selected : null
  const pickingKey = picking && route.some((stop) => stop.key === picking) ? picking : null

  // Leaving the page with unsaved edits: ask first (in-app links and closing the tab).
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Escape cancels "pick on map".
  useEffect(() => {
    if (!pickingKey) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicking(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pickingKey])

  function addAt(index: number) {
    setSelected(actions.addStopAt(index))
    setPicking(null)
  }

  function togglePick(key: string) {
    const next = pickingKey === key ? null : key
    setPicking(next)
    // On phones the map sits above the list: bring it into view.
    if (next) mapRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const errors = planner.showErrors && planner.validation ? planner.validation.stopErrors : null
  const located = route.filter(hasLocation).length

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-pulse-200">Route planner</p>
          <h1 className="mt-2 font-display text-4xl text-ink-50 sm:text-5xl">{trip.name}</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-300">
            Put your stops in order and choose how you travel between them. Every trip member can edit; changes are
            shared once you press <span className="text-ink-100">Save route</span>.
          </p>
        </div>
        <p className="font-mono text-xs text-ink-400 tabular">
          {route.length} {route.length === 1 ? 'stop' : 'stops'} · {located} on the map
        </p>
      </header>

      {planner.newerSavedElsewhere && dirty && (
        <Alert
          tone="warning"
          title="Someone else saved a newer route"
          action={
            <Button variant="secondary" size="sm" onClick={planner.loadLatest}>
              Load latest
            </Button>
          }
        >
          Your unsaved edits are based on an older version. Loading the latest route discards your edits.
        </Alert>
      )}

      {save.status === 'error' &&
        (save.conflict ? (
          !planner.newerSavedElsewhere && (
            <Alert
              tone="warning"
              title="The route changed while you were editing"
              action={
                <Button variant="secondary" size="sm" onClick={planner.loadLatest}>
                  Load latest
                </Button>
              }
            >
              {save.message}
            </Alert>
          )
        ) : (
          <Alert tone="error" title="The route wasn’t saved">
            {save.message}
          </Alert>
        ))}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:items-start">
        <div
          ref={mapRef}
          className="h-[46vh] min-h-[300px] scroll-mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-void-900 shadow-panel lg:sticky lg:top-6 lg:h-[calc(100dvh-9rem)] lg:min-h-[520px]"
        >
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center gap-2 text-sm text-ink-400">
                <Spinner /> Loading map…
              </div>
            }
          >
            <RouteMap
              stops={route}
              selectedKey={selectedKey}
              pickingKey={pickingKey}
              onSelect={(key) => {
                setSelected(key)
                setPicking(null)
              }}
              onPlace={(key, latitude, longitude) => {
                actions.updateStop(key, { latitude, longitude })
                setPicking(null)
              }}
            />
          </Suspense>
        </div>

        <section aria-labelledby="itinerary-heading" className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="itinerary-heading" className="font-display text-2xl text-ink-50">
              Itinerary
            </h2>
            <p className="text-xs text-ink-500">Map lines are straight, not road routes.</p>
          </div>

          {route.length === 0 ? (
            <Card>
              <EmptyState
                icon={MapPinned}
                title="No stops yet"
                description="Every route starts with where you begin and where you end. Add those two, then fill in the stops along the way."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        actions.seedFromTrip()
                        setSelected(null)
                      }}
                    >
                      <Sparkles className="size-4" aria-hidden />
                      {trip.origin || trip.destination
                        ? `Start from ${[trip.origin, trip.destination].filter(Boolean).join(' → ')}`
                        : 'Add start and end'}
                    </Button>
                  </div>
                }
              />
            </Card>
          ) : (
            <>
              <RouteTimeline
                stops={route}
                selectedKey={selectedKey}
                pickingKey={pickingKey}
                errors={errors}
                onSelect={(key) => {
                  setSelected(key)
                  setPicking(null)
                }}
                onTogglePick={togglePick}
                onAddAt={addAt}
                onRemove={actions.removeStop}
                onMove={actions.moveStop}
                onChange={actions.updateStop}
                onModeChange={actions.setLegMode}
              />
              <Button
                variant="secondary"
                className="mt-4 w-full border-dashed"
                disabled={route.length >= MAX_STOPS}
                onClick={() => addAt(route.length)}
              >
                <Plus className="size-4" aria-hidden />
                {route.length >= MAX_STOPS ? `Up to ${MAX_STOPS} stops` : 'Add stop at the end'}
              </Button>
            </>
          )}

          <SaveBar planner={planner} />
        </section>
      </div>

      {blocker.state === 'blocked' && (
        <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-void-950/70 p-4 sm:items-center">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-title"
            aria-describedby="leave-text"
            className="w-full max-w-sm rounded-xl border border-white/10 bg-void-900 p-6 shadow-panel"
          >
            <h2 id="leave-title" className="font-display text-2xl text-ink-50">
              Leave without saving?
            </h2>
            <p id="leave-text" className="mt-2 text-sm text-ink-300">
              Your route changes haven’t been saved. They’ll be lost if you leave.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => blocker.proceed()}>
                Leave
              </Button>
              <Button variant="secondary" autoFocus onClick={() => blocker.reset()}>
                Keep editing
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function SaveBar({ planner }: { planner: RoutePlanner }) {
  const { dirty, save } = planner
  const saving = save.status === 'saving'

  return (
    <div className="sticky bottom-3 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-void-900/95 px-4 py-3 shadow-panel backdrop-blur">
      <p className="flex items-center gap-2 text-sm" aria-live="polite">
        {saving ? (
          <span className="flex items-center gap-2 text-ink-300">
            <Spinner /> Saving…
          </span>
        ) : dirty ? (
          <span className="text-ember-300">Unsaved changes</span>
        ) : save.status === 'saved' ? (
          <span className="flex items-center gap-2 text-emerald-300">
            <CircleCheck className="size-4" aria-hidden /> Saved for all trip members
          </span>
        ) : (
          <span className="text-ink-400">No unsaved changes</span>
        )}
      </p>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={planner.discard}>
          Discard
        </Button>
        <Button size="sm" disabled={!dirty} loading={saving} onClick={() => void planner.saveNow()}>
          Save route
        </Button>
      </div>
    </div>
  )
}

function PlannerSkeleton() {
  return (
    <div className="grid animate-pulse gap-6 lg:grid-cols-[minmax(0,1fr)_400px]" aria-hidden>
      <div className="h-[46vh] rounded-2xl bg-void-900 lg:h-[560px]" />
      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-20 rounded-xl bg-void-900" />
        ))}
      </div>
    </div>
  )
}
