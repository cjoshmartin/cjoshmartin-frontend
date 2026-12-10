'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

import { PixelIconSvg } from './PixelIconSvg.tsx'
import { availableMasters, resolveFit, type MasterSize, type PixelMasters } from './pixelGrid.ts'

/*
 * The browser half of PixelIcon, for an icon whose text size isn't known in advance: it reads the
 * font size the icon inherits and picks the master and scale for it, the way the handoff's
 * <px-icon> did. The server renders it at 0.72em with its biggest master; the first layout effect
 * snaps it to whole pixels before paint. One shared resize listener re-measures every icon in a
 * single frame, for text that changes size with the viewport.
 */
export interface FittedPixelIconProps {
  name: string
  /** Only this icon's masters, so a server component sends one icon, not the whole set. */
  masters: PixelMasters
  master?: MasterSize
  scale?: number
  label?: string
  grid?: boolean
  className?: string
  style?: CSSProperties
}

const listeners = new Set<() => void>()
let frame = 0

function remeasureAll() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    listeners.forEach((measure) => measure())
  })
}

function onResize(measure: () => void) {
  if (listeners.size === 0) window.addEventListener('resize', remeasureAll)
  listeners.add(measure)
  return () => {
    listeners.delete(measure)
    if (listeners.size === 0) {
      window.removeEventListener('resize', remeasureAll)
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
}

export function FittedPixelIcon({ name, masters, master, scale, label, grid, className, style }: FittedPixelIconProps) {
  const ref = useRef<SVGSVGElement>(null)
  const [fontSize, setFontSize] = useState<number | null>(null)

  useLayoutEffect(() => {
    const svg = ref.current
    if (!svg) return
    const measure = () => setFontSize(parseFloat(getComputedStyle(svg).fontSize) || 16)
    measure()
    return onResize(measure)
  }, [])

  const sizes = availableMasters(masters)
  const fit = fontSize === null ? null : resolveFit(masters, { fontSize, master, scale })
  const n = fit?.master ?? sizes[sizes.length - 1]
  if (n === undefined) return null
  return (
    <PixelIconSvg
      svgRef={ref}
      name={name}
      master={masters[n]!}
      n={n}
      scale={fit?.scale ?? null}
      label={label}
      grid={grid}
      className={className}
      style={style}
    />
  )
}
