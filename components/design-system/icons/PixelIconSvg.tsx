import type { CSSProperties, Ref } from 'react'

import { ditheredOut, pixelPath, type MasterSize, type PixelMaster } from './pixelGrid.ts'

/*
 * Draws one master as an SVG: n × n pixels at a whole-number scale, crisp edges, in currentColor,
 * sitting on the text baseline. No hooks, so it renders anywhere: PixelIcon uses it on the server,
 * FittedPixelIcon in the browser.
 */
export interface PixelIconSvgProps {
  /** The icon's name, written to data-pixel-icon. */
  name: string
  /** The master to draw. */
  master: PixelMaster
  /** Its grid size. */
  n: MasterSize
  /** Whole-number scale. null before the font size is known: the icon is then sized 0.72em, roughly right. */
  scale: number | null
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  label?: string
  /** Debug grid: pixel lines, and faint dots where the dither removed a pixel. */
  grid?: boolean
  className?: string
  style?: CSSProperties
  svgRef?: Ref<SVGSVGElement>
}

export function PixelIconSvg({ name, master, n, scale, label, grid = false, className, style, svgRef }: PixelIconSvgProps) {
  const size = scale === null ? '0.72em' : n * scale
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      fill="currentColor"
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-pixel-icon={name}
      data-fit={scale === null ? undefined : `${n}x${scale}`}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'baseline', flexShrink: 0, overflow: 'visible', ...style }}
    >
      <path d={pixelPath(master)} />
      {grid && (
        <g
          style={{ fill: 'var(--mint, #85ffa7)', stroke: 'var(--mint, #85ffa7)' }}
          fillOpacity={0.35}
          strokeOpacity={0.3}
          strokeWidth={1 / (scale ?? 1)}
          shapeRendering="auto"
        >
          {Array.from({ length: n + 1 }, (_, i) => (
            <path key={i} d={`M${i} 0V${n}M0 ${i}H${n}`} />
          ))}
          {ditheredOut(master).map(({ x, y }) => (
            <rect key={`${x},${y}`} x={x + 0.35} y={y + 0.35} width={0.3} height={0.3} stroke="none" />
          ))}
        </g>
      )}
    </svg>
  )
}
