import type { CSSProperties } from 'react'

/*
 * The segmented CRT bar: a 1px frame with a soft glow around a fill made of 7px blocks with 2px
 * gaps. ModelViewer's LOADING / ROTATION bar introduced it; ProgressBar uses it too (REP-242), so
 * both are drawn from here.
 */

/** Phosphor colors a bar can be drawn in. Mint on dark surfaces; black on the light (mint, paper) ones. */
export const BAR_TONES = { mint: 'var(--mint)', white: 'var(--white)', black: 'var(--black)' } as const

export type BarTone = keyof typeof BAR_TONES

/** The fill's blocks: 7px of `ink`, then a 2px gap. */
export const barSegments = (ink: string) => `repeating-linear-gradient(90deg, ${ink} 0 7px, transparent 7px 9px)`

/** The glow around the frame and the fill. */
export const barGlow = (ink: string) => `0 0 6px ${ink}`

/** The frame: a 1px `ink` border with a 2px inset around the fill and a glow, `height` tall in all. */
export const barFrameStyle = (ink: string, height: number): CSSProperties => ({
  position: 'relative',
  boxSizing: 'border-box',
  height,
  padding: 2,
  border: `1px solid ${ink}`,
  boxShadow: barGlow(ink),
})

/** The fill, as wide as `width` (a CSS width) of the frame's inside. */
export const barFillStyle = (ink: string, width: string): CSSProperties => ({
  height: '100%',
  width,
  background: barSegments(ink),
  boxShadow: barGlow(ink),
})
