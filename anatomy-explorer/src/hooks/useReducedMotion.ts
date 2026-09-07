import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Live `prefers-reduced-motion` state.
 *
 * Reduced motion is not "slower" here — it is instant. Every tween in the app
 * checks this and assigns its target directly, and the blood particles hold
 * still. Every state stays reachable either way.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(QUERY).matches,
  )

  useEffect(() => {
    const mql = window.matchMedia(QUERY)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/**
 * Frame-loop-safe read. `useFrame` callbacks must not close over stale state,
 * and must not re-subscribe every frame, so they read this instead.
 */
export const motionPreference = {
  reduced: typeof window !== 'undefined' && window.matchMedia(QUERY).matches,
}

if (typeof window !== 'undefined') {
  window.matchMedia(QUERY).addEventListener('change', (e) => {
    motionPreference.reduced = e.matches
  })
}
