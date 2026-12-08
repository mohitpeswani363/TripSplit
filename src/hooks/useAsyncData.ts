import { useCallback, useEffect, useRef, useState } from 'react'

export type AsyncData<T> = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: T }

export type AsyncDataResult<T> = AsyncData<T> & {
  /** True while a reload runs and the previous data is still on screen. */
  refreshing: boolean
  reload: () => void
}

type Settled<T> = { key: string; request: number } & ({ ok: true; data: T } | { ok: false; error: unknown })

/**
 * Loads real data (e.g. from Supabase) for `key` and loads again when the key
 * changes or reload() is called. Pass key = null to wait (e.g. no user yet).
 * Results that belong to an old key are never shown.
 */
export function useAsyncData<T>(key: string | null, load: () => Promise<T>): AsyncDataResult<T> {
  // Keep the latest loader without making it an effect dependency.
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  const [request, setRequest] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)

  useEffect(() => {
    if (key === null) return
    let cancelled = false
    loadRef.current().then(
      (data) => {
        if (!cancelled) setSettled({ key, request, ok: true, data })
      },
      (error: unknown) => {
        if (!cancelled) setSettled({ key, request, ok: false, error })
      },
    )
    return () => {
      cancelled = true
    }
  }, [key, request])

  const reload = useCallback(() => setRequest((count) => count + 1), [])

  const current = settled && settled.key === key ? settled : null
  const stale = current !== null && current.request !== request

  if (!current) return { status: 'loading', refreshing: false, reload }
  if (current.ok) return { status: 'ready', data: current.data, refreshing: stale, reload }
  // Retrying after an error shows the loading state again.
  if (stale) return { status: 'loading', refreshing: false, reload }
  return { status: 'error', error: current.error, refreshing: false, reload }
}
