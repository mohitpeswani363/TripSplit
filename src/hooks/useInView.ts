import { useEffect, useState } from 'react'

type InViewOptions = {
  rootMargin?: string
  threshold?: number
  /** Stop observing after the element first becomes visible. */
  once?: boolean
}

/**
 * Tracks whether an element is on screen.
 * Returns a callback ref to attach to the element, and the visibility flag.
 */
export function useInView<T extends Element>({ rootMargin = '0px', threshold = 0, once = false }: InViewOptions = {}) {
  const [element, setElement] = useState<T | null>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    if (!element) return
    if (typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setInView(true), 0)
      return () => window.clearTimeout(id)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting && once) observer.disconnect()
      },
      { rootMargin, threshold },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [element, rootMargin, threshold, once])

  return [setElement, inView] as const
}
