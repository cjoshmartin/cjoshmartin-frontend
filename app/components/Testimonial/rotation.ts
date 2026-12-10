/*
 * The order the home page shows its testimonials in: at random, each one once per cycle, never the
 * same one twice in a row. Kept free of app imports so unit tests can load it.
 */

export interface RotationState {
  /** The testimonial showing. */
  index: number
  /** The testimonials shown in this cycle, including `index`. */
  shown: ReadonlySet<number>
}

export const FIRST_TURN: RotationState = { index: 0, shown: new Set([0]) }

/**
 * The turn after `state`, for `count` testimonials (at least 2): one not shown yet in this cycle,
 * or, once every testimonial has had a turn, the start of a fresh cycle with any but the current
 * one. `random` returns a number in [0, 1), like Math.random.
 */
export function nextTurn(count: number, state: RotationState, random: () => number = Math.random): RotationState {
  const all = Array.from({ length: count }, (_, i) => i)
  const shown = new Set(state.shown)
  shown.add(state.index)

  let candidates = all.filter((i) => !shown.has(i))
  if (candidates.length === 0) {
    // every testimonial has had a turn - start a fresh cycle
    candidates = all.filter((i) => i !== state.index)
    shown.clear()
    shown.add(state.index)
  }

  const index = candidates[Math.floor(random() * candidates.length)]!
  shown.add(index)
  return { index, shown }
}
