/**
 * The home page's testimonial order (app/components/TestimonialProgress/rotation.ts). The next turn
 * is chosen a whole cycle ahead, so its portrait can load before it shows.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { FIRST_TURN, nextTurn, type RotationState } from '../app/components/TestimonialProgress/rotation.ts'

/** A `random` that always picks candidate `n` (of however many there are). */
function pick(n: number, of: number): () => number {
  return () => (n + 0.5) / of
}

describe('nextTurn', () => {
  it('starts on the first testimonial', () => {
    assert.equal(FIRST_TURN.index, 0)
    assert.deepEqual(Array.from(FIRST_TURN.shown), [0])
  })

  it('picks only testimonials not shown yet in this cycle', () => {
    const state: RotationState = { index: 2, shown: new Set([0, 2]) }
    assert.equal(nextTurn(4, state, pick(0, 2)).index, 1)
    assert.equal(nextTurn(4, state, pick(1, 2)).index, 3)
  })

  it('records the new turn as shown', () => {
    const next = nextTurn(4, { index: 0, shown: new Set([0]) }, pick(1, 3))
    assert.equal(next.index, 2)
    assert.deepEqual(Array.from(next.shown).sort(), [0, 2])
  })

  it('shows every testimonial once per cycle, then starts a fresh cycle without repeating the last one', () => {
    let state = FIRST_TURN
    const order = [state.index]
    for (let i = 1; i < 5; i++) {
      state = nextTurn(5, state, () => 0.99)
      order.push(state.index)
    }
    assert.deepEqual(Array.from(order).sort(), [0, 1, 2, 3, 4])

    const fresh = nextTurn(5, state, () => 0)
    assert.notEqual(fresh.index, state.index)
    assert.deepEqual(Array.from(fresh.shown).sort(), [state.index, fresh.index].sort())
  })

  it('never shows the same testimonial twice in a row', () => {
    let state = FIRST_TURN
    for (let i = 0; i < 50; i++) {
      const next = nextTurn(3, state)
      assert.notEqual(next.index, state.index)
      state = next
    }
  })

  it('does not change the state it was given', () => {
    const state: RotationState = { index: 0, shown: new Set([0]) }
    nextTurn(3, state, () => 0)
    assert.deepEqual(Array.from(state.shown), [0])
  })
})
