import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useAsyncData } from '@/hooks/useAsyncData'
import type { TransportMode, Trip } from '@/types/database'
import { isRouteConflict, fetchRoute, saveRoute, subscribeToRouteChanges, type SavedRoute } from '../api/routeApi'
import { fetchTrip } from '../api/tripsApi'
import {
  draftFromDatabase,
  insertStop,
  moveStop,
  removeStop,
  routesDiffer,
  seedFromTrip,
  setLegMode,
  updateStop,
  validateRoute,
  type RouteStopDraft,
} from '../lib/routePlan'
import { toTripErrorMessage } from '../lib/tripErrors'

type Editor = {
  tripId: string
  /** Revision of the saved route this draft is based on. */
  revision: number
  saved: RouteStopDraft[]
  draft: RouteStopDraft[]
}

export type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved' }
  | { status: 'error'; message: string; conflict: boolean }

const POLL_MS = 60_000

function editorFrom(tripId: string, route: SavedRoute): Editor {
  const stops = draftFromDatabase(route.stops, route.legs)
  return { tripId, revision: route.revision, saved: stops, draft: stops }
}

/**
 * Loads a trip's route, holds the user's unsaved edits, saves them atomically and
 * keeps the planner in sync with other members (Realtime + refresh on focus + polling).
 * A newer saved route is applied automatically only when there are no unsaved edits.
 */
export function useRoutePlanner(tripId: string) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const loaded = useAsyncData<{ trip: Trip; route: SavedRoute } | null>(
    userId ? `${userId}:${tripId}:route` : null,
    async () => {
      const trip = await fetchTrip(tripId)
      return trip ? { trip, route: await fetchRoute(tripId) } : null
    },
  )
  const { reload } = loaded

  const [editor, setEditor] = useState<Editor | null>(null)
  const [save, setSave] = useState<SaveState>({ status: 'idle' })
  const [showErrors, setShowErrors] = useState(false)
  const [remoteRevision, setRemoteRevision] = useState(0)

  const data = loaded.status === 'ready' ? loaded.data : null
  const dirty = editor ? routesDiffer(editor.draft, editor.saved) : false

  // Adopt the loaded route: the first time, for a different trip, or when a NEWER save
  // arrives and the user has nothing unsaved. (State derived during render, no effect needed.)
  if (data && (!editor || editor.tripId !== tripId || (data.route.revision > editor.revision && !dirty))) {
    setEditor(editorFrom(tripId, data.route))
  }

  // ------------------------------------------------------------ keep in sync with other members
  const busy = useRef({ dirty, saving: false })
  useEffect(() => {
    busy.current.dirty = dirty
  })

  useEffect(() => {
    if (!userId) return
    const refreshIfIdle = () => {
      if (!busy.current.dirty && !busy.current.saving && document.visibilityState === 'visible') reload()
    }
    const unsubscribe = subscribeToRouteChanges(tripId, (revision) => {
      if (revision !== null) setRemoteRevision((current) => Math.max(current, revision))
      refreshIfIdle()
    })
    window.addEventListener('focus', refreshIfIdle)
    const timer = window.setInterval(refreshIfIdle, POLL_MS)
    return () => {
      unsubscribe()
      window.removeEventListener('focus', refreshIfIdle)
      window.clearInterval(timer)
    }
  }, [tripId, userId, reload])

  // ------------------------------------------------------------ edits (local until saved)
  const edit = useCallback((change: (route: RouteStopDraft[]) => RouteStopDraft[]) => {
    setEditor((current) => (current ? { ...current, draft: change(current.draft) } : current))
    setSave((current) => (current.status === 'saved' ? { status: 'idle' } : current))
  }, [])

  const actions = {
    /** Adds a stop at `index` and returns its key. */
    addStopAt: (index: number, patch: Partial<RouteStopDraft> = {}) => {
      const key = `new-${crypto.randomUUID()}`
      edit((route) => insertStop(route, index, { ...patch, key }).route)
      return key
    },
    removeStop: (key: string) => edit((route) => removeStop(route, key)),
    moveStop: (from: number, to: number) => edit((route) => moveStop(route, from, to)),
    updateStop: (key: string, patch: Partial<RouteStopDraft>) => edit((route) => updateStop(route, key, patch)),
    setLegMode: (key: string, mode: TransportMode) => edit((route) => setLegMode(route, key, mode)),
    seedFromTrip: () => {
      if (data) edit(() => seedFromTrip(data.trip.origin, data.trip.destination))
    },
  }

  async function saveNow() {
    if (!editor || save.status === 'saving') return
    const validation = validateRoute(editor.draft)
    if (!validation.ok) {
      setShowErrors(true)
      setSave({
        status: 'error',
        message: validation.routeError ?? 'Some stops need fixing before the route can be saved. They are marked below.',
        conflict: false,
      })
      return
    }
    setSave({ status: 'saving' })
    busy.current.saving = true
    try {
      const fresh = await saveRoute(tripId, editor.revision, editor.draft)
      setEditor(editorFrom(tripId, fresh))
      setShowErrors(false)
      setSave({ status: 'saved' })
    } catch (error) {
      setSave({ status: 'error', message: toTripErrorMessage(error), conflict: isRouteConflict(error) })
    } finally {
      busy.current.saving = false
    }
  }

  function discard() {
    setEditor((current) => (current ? { ...current, draft: current.saved } : current))
    setShowErrors(false)
    setSave({ status: 'idle' })
  }

  /** Throw away local edits and load the latest saved route. */
  function loadLatest() {
    setEditor(null)
    setShowErrors(false)
    setSave({ status: 'idle' })
    reload()
  }

  const newerSavedElsewhere =
    editor !== null && save.status !== 'saving' && Math.max(remoteRevision, data?.route.revision ?? 0) > editor.revision

  return {
    status: loaded.status,
    error: loaded.status === 'error' ? loaded.error : null,
    reload,
    trip: data?.trip ?? null,
    notFound: loaded.status === 'ready' && loaded.data === null,
    route: editor?.draft ?? [],
    ready: editor !== null,
    dirty,
    save,
    validation: editor ? validateRoute(editor.draft) : null,
    showErrors,
    newerSavedElsewhere,
    actions,
    saveNow,
    discard,
    loadLatest,
  }
}

export type RoutePlanner = ReturnType<typeof useRoutePlanner>
