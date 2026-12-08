import { useEffect, useRef } from 'react'

type SceneReadyProps = {
  onReady?: () => void
}

/**
 * Rendered last inside the Canvas Suspense boundary, so it only mounts once every
 * texture has loaded. The still poster then cross-fades to a fully drawn Earth.
 */
export function SceneReady({ onReady }: SceneReadyProps) {
  const callback = useRef(onReady)

  useEffect(() => {
    callback.current = onReady
  }, [onReady])

  useEffect(() => {
    // Wait one frame so the first frame with the Earth is on screen before the poster fades.
    const id = requestAnimationFrame(() => callback.current?.())
    return () => cancelAnimationFrame(id)
  }, [])

  return null
}
