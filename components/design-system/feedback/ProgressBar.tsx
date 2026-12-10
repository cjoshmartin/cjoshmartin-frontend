'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { startProgressTimer } from './progressTimer.ts'
import { BAR_TONES, BAR_WRAP_KEYFRAMES, barFillStyle, barFrameStyle, barSegments, barWrapAnimation, type BarTone } from './segmentedBar.ts'

/*
 * Timer bar, from app/components/TestimonialProgress (and the /screen kiosk): a fill grows left to
 * right over `duration` seconds, then calls onComplete. Pass `value` (0–1) for a static bar.
 * Since REP-242 it is drawn like ModelViewer's LOADING bar (segmentedBar.ts): glowing 7px blocks in
 * a 1px frame, mint on dark surfaces and black on light ones. Each time it fills and starts over
 * (a `loop` lap, or a new `cycleKey`, as the testimonials rotate) it plays the viewer's wrap: the
 * new fill blinks, the old full fill drops out in flickers, and the frame flares.
 * A timer (progressTimer.ts) calls onComplete, not the fill's animationend, so it fires every
 * `duration` seconds even with reduced motion, where the fill shows full at once instead of growing.
 */
export interface ProgressBarProps {
  /** Seconds to fill. Default 30 (testimonials); the kiosk uses 15. */
  duration?: number
  /** 0–1 for a static bar instead of the timer. */
  value?: number
  /** px, frame included. 16 for testimonials, 20 for the kiosk. */
  height?: number
  /** Draw the frame around the fill. Default true. */
  track?: boolean
  /** "mint" (default) on dark surfaces, "black" on light ones (mint, paper), or "white". */
  tone?: BarTone
  /** The phosphor glow around the frame and the blocks, and the frame's flare when it starts over. Default true. */
  glow?: boolean
  /** Start over each time the bar fills (onComplete still fires every lap). Default false. */
  loop?: boolean
  /** Called when the bar fills, `duration` seconds after it starts (also with reduced motion). */
  onComplete?: () => void
  /** Change to restart the timer. */
  cycleKey?: string | number
}

export function ProgressBar({ duration = 30, value, height = 16, track = true, tone = 'mint', glow = true, loop = false, onComplete, cycleKey }: ProgressBarProps) {
  const ink = BAR_TONES[tone] ?? BAR_TONES.mint
  const [lap, setLap] = useState(0)
  // The latest onComplete, so a parent passing a new function each render doesn't restart the timer.
  const complete = useRef(onComplete)
  useEffect(() => {
    complete.current = onComplete
  }, [onComplete])
  useEffect(() => {
    if (value != null) return
    return startProgressTimer(duration, () => {
      complete.current?.()
      if (loop) setLap((v) => v + 1)
    })
  }, [duration, value, loop, cycleKey, lap])
  const anim = 'ds-progress-' + String(duration).replace('.', '_')
  // Each start of the bar has its own key. Every start after the first follows a full bar, so it
  // plays the wrap; its parts are keyed by it, so each start mounts them afresh and they play again.
  const start = String(cycleKey) + ':' + lap
  const [firstStart] = useState(start)
  const wrapped = value == null && start !== firstStart
  const inset = track ? 2 : 0
  return (
    <div style={track ? { width: '100%', ...barFrameStyle(ink, height, glow) } : { position: 'relative', width: '100%', height }}>
      <style>{'@keyframes ' + anim + '{from{width:0%}to{width:100%}}' + BAR_WRAP_KEYFRAMES}</style>
      {wrapped && track && glow && (
        <div
          key={'flare:' + start}
          aria-hidden="true"
          style={{ position: 'absolute', inset: -1, pointerEvents: 'none', '--bar-ink': ink, animation: barWrapAnimation.flare } as CSSProperties}
        ></div>
      )}
      {wrapped && (
        <div
          key={'ghost:' + start}
          aria-hidden="true"
          style={{ position: 'absolute', top: inset, bottom: inset, left: inset, right: inset, background: barSegments(ink), opacity: 0, pointerEvents: 'none', animation: barWrapAnimation.ghost }}
        ></div>
      )}
      <div
        key={start}
        style={value != null
          ? barFillStyle(ink, Math.max(0, Math.min(1, value)) * 100 + '%', glow)
          : { ...barFillStyle(ink, '0', glow), animation: anim + ' ' + duration + 's linear forwards' + (wrapped ? ', ' + barWrapAnimation.blink : '') }}
      ></div>
    </div>
  )
}
