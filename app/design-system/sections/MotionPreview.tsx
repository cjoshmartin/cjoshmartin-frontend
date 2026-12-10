'use client'

import { useEffect, useState, type CSSProperties } from 'react'

import type { MotionPreviewKind } from '../../../components/design-system/tokenMap.ts'

/*
 * The Motion table's Preview cell: a looping example that runs the row's token as a real CSS
 * transition. A timer flips the example on and off every 1.6s; the transition does the moving.
 * With prefers-reduced-motion the timer never starts (and tokens.css zeroes transitions anyway).
 */

const PERIOD = 1600

function useToggle(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setOn((value) => !value), PERIOD)
    return () => window.clearInterval(id)
  }, [])
  return on
}

const note: CSSProperties = { color: 'var(--gray-5)', fontSize: 'var(--text-caption)' }

export function MotionPreview({ kind, token }: { kind: MotionPreviewKind; token: string }) {
  const on = useToggle()
  const v = `var(${token})`
  const attrs = { 'data-preview': kind, 'data-preview-token': token }

  if (kind === 'duration' || kind === 'easing') {
    // A dot crossing a track: durations at the standard ease, eases over a fixed 1s so the curve shows.
    const transition = kind === 'duration' ? `transform ${v} var(--ease-standard)` : `transform 1s ${v}`
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ position: 'relative', width: 140, height: 12, background: 'var(--gray-2)' }}>
          <div {...attrs} style={{ width: 12, height: 12, background: 'var(--mint)', transition, transform: on ? 'translateX(128px)' : 'none' }}></div>
        </div>
        {kind === 'easing' && <span style={note}>over 1s</span>}
      </div>
    )
  }

  // Scales: the hover scale on what it's for, at the base duration.
  const transition = 'transform var(--duration-base) var(--ease-standard)'
  const style: CSSProperties = { display: 'inline-block', transition, ['--to' as string]: v, transform: on ? 'scale(var(--to))' : 'none' }
  if (kind === 'scale-link') {
    return (
      <span {...attrs} style={{ ...style, color: 'var(--color-link)', padding: '2px 6px' }}>
        [Blog]
      </span>
    )
  }
  return (
    <div {...attrs} style={{ ...style, width: 120, padding: '8px 10px', background: 'var(--surface-mint)', color: 'var(--on-surface-light)', fontSize: 'var(--text-caption)' }}>
      Card
    </div>
  )
}
