/*
 * ProgressBar's timer. The bar's fill is a CSS animation, but the bar finishes on a timer, not on
 * the animation's `animationend`: with reduced motion the global rule in tokens.css cuts every
 * animation to 0ms, so `animationend` fires at once and a rotation driven by it would spin as fast
 * as frames render. The timer runs `duration` seconds whatever the motion setting.
 *
 * Kept free of React so unit tests can call it.
 */

/** Schedules and cancels a timeout, like setTimeout and clearTimeout. */
export interface TimerApi {
  set: (callback: () => void, ms: number) => unknown
  clear: (handle: unknown) => void
}

const GLOBAL_TIMERS: TimerApi = {
  set: (callback, ms) => setTimeout(callback, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}

/** Calls `onDone` once, `durationSeconds` from now. Returns a function that cancels it. */
export function startProgressTimer(durationSeconds: number, onDone: () => void, timers: TimerApi = GLOBAL_TIMERS): () => void {
  const handle = timers.set(onDone, Math.max(0, durationSeconds) * 1000)
  return () => timers.clear(handle)
}
