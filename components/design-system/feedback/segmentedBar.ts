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

/** The frame: a 1px `ink` border with a 2px inset around the fill and a glow (unless `glow` is false), `height` tall in all. */
export const barFrameStyle = (ink: string, height: number, glow = true): CSSProperties => ({
  position: 'relative',
  boxSizing: 'border-box',
  height,
  padding: 2,
  border: `1px solid ${ink}`,
  ...(glow ? { boxShadow: barGlow(ink) } : {}),
})

/** The fill, as wide as `width` (a CSS width) of the frame's inside, glowing unless `glow` is false. */
export const barFillStyle = (ink: string, width: string, glow = true): CSSProperties => ({
  height: '100%',
  width,
  background: barSegments(ink),
  ...(glow ? { boxShadow: barGlow(ink) } : {}),
})

/*
 * The wrap: what plays when a bar that filled starts over, as ModelViewer's ROTATION bar does when
 * it crosses 360° → 0°. For 0.42s, in 7 steps of 60ms: the new fill blinks in and out, the old full
 * fill drops out in stepped flickers behind it, and the frame's glow flares and settles. The global
 * reduced-motion rule in tokens.css cuts it to nothing.
 */
export const WRAP_MS = 420
const WRAP_STEPS = 7
const at = (step: number) => `${+((step / WRAP_STEPS) * 100).toFixed(2)}%`
const frames = (name: string, value: (step: number) => string, end: string) =>
  `@keyframes ${name}{${Array.from({ length: WRAP_STEPS }, (_, step) => `${at(step)}{${value(step)}}`).join('')}100%{${end}}}`

/**
 * The wrap's keyframes. Each uses `--bar-ink` for its color, so one set serves every tone: set it on
 * the element that runs `ds-bar-flare`.
 */
export const BAR_WRAP_KEYFRAMES = [
  // The new fill: on, off (0.1), on, … as the viewer's fill does.
  frames('ds-bar-blink', (step) => `opacity:${step % 2 ? 0.1 : 1}`, 'opacity:1'),
  // The old full fill: off (0.15) on odd steps, fading out on even ones, then gone.
  frames('ds-bar-ghost', (step) => `opacity:${step % 2 ? 0.15 : +Math.max(0, 1 - step / WRAP_STEPS).toFixed(3)}`, 'opacity:0'),
  // The frame's glow: 14px, shrinking 1.5px a step, with an inner glow, then back to the frame's own.
  frames(
    'ds-bar-flare',
    (step) => `box-shadow:0 0 ${14 - step * 1.5}px var(--bar-ink),inset 0 0 8px color-mix(in srgb,var(--bar-ink) 50%,transparent)`,
    'box-shadow:none',
  ),
].join('')

/** `animation` values for the wrap's parts. step-end holds each step's value until the next. */
export const barWrapAnimation = {
  blink: `ds-bar-blink ${WRAP_MS}ms step-end`,
  ghost: `ds-bar-ghost ${WRAP_MS}ms step-end forwards`,
  flare: `ds-bar-flare ${WRAP_MS}ms step-end forwards`,
}
