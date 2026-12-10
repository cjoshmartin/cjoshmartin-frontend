'use client'

import dynamic from 'next/dynamic'
import type { CSSProperties } from 'react'

/*
 * ASCII fluid background: pointer trails leave ink that swirls and is drawn as brightness-mapped
 * glyphs. The export ported the site's WebGL engine; this reuses the site's own component
 * (components/ui/ascii-fluid.tsx) instead of keeping a second copy. It fills its positioned parent.
 * Site usage: page background (cellSize 12, animate) and header (cellSize 8, animate false).
 * Loaded on the client only, like app/components/layout/LazyAsciiFluid.tsx (which this replaced in
 * REP-242): it only ever draws on a canvas, and its WebGL code stays out of the first page load.
 */
const SiteAsciiFluid = dynamic(() => import('../../ui/ascii-fluid.tsx').then((mod) => mod.AsciiFluid), { ssr: false })

export interface AsciiFluidProps {
  /** Ink color (hex). Default #85ffa7 (--ascii-ink). */
  color?: string
  /** Stage color (hex). Default #000000 (--ascii-paper). */
  backgroundColor?: string
  /** Glyph cell size in px. Site: 12 for the page background, 8 for the header. */
  cellSize?: number
  /** Sparse → dense brightness ramp. Default: the engine's DEFAULT_CHARSET. */
  charset?: string
  /** Trail force. Default 1. */
  force?: number
  /** How fast trails fade. Default 0.05. */
  dissipation?: number
  /** Brush size 0–1. Default 0.55. */
  brush?: number
  /** Ambient swirl when idle. Default true; the header uses false. */
  animate?: boolean
  /** Follow the pointer. Default true. */
  interactive?: boolean
  style?: CSSProperties
}

export function AsciiFluid({
  color = '#85ffa7',
  backgroundColor = '#000000',
  cellSize = 12,
  charset,
  force = 1,
  dissipation = 0.05,
  brush = 0.55,
  animate = true,
  interactive = true,
  style,
}: AsciiFluidProps) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', ...style }}>
      <SiteAsciiFluid
        theme="dark"
        color={color}
        backgroundColor={backgroundColor}
        cellSize={cellSize}
        charset={charset}
        force={force}
        dissipation={dissipation}
        brush={brush}
        animate={animate}
        interactive={interactive}
      />
    </div>
  )
}
