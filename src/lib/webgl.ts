let cachedResult: boolean | null = null

/** True if the browser can create a WebGL context. The result is cached after the first check. */
export function isWebGLAvailable(): boolean {
  if (cachedResult !== null) return cachedResult
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    cachedResult = Boolean(gl)
    // Free the probe context immediately; browsers limit how many can exist.
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cachedResult = false
  }
  return cachedResult
}
