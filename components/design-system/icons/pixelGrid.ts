/*
 * The pixel icon engine, from the Claude Design handoff "Pixel Icon Library" (px-icons.js): the icon
 * data format, how an icon picks a master and a scale for a font size, and how a master turns into
 * pixels. Plain functions with no React, so the server, the client, the tests and the
 * scripts/pixel-icons tools all share them. The style rules are in docs/design-system/pixel-icons.md.
 */

/** The hand-drawn grid sizes, in pixels. Every icon has 9 and 11; 5 and 7 are optional. */
export const MASTER_SIZES = [5, 7, 9, 11] as const
export type MasterSize = (typeof MASTER_SIZES)[number]

/** The groups of the set, in the order /design-system shows them. Add a new one at the end. */
export const PIXEL_ICON_GROUPS = ['Interface', 'Social', 'Tech', 'Tech logos'] as const
export type PixelIconGroup = (typeof PIXEL_ICON_GROUPS)[number]

/** The icon aims at the cap height of its text: font size × 0.72. */
export const CAP_HEIGHT = 0.72
/** Cost of each scale step above 1, so the icon prefers a bigger master to upscaling a smaller one. */
export const SCALE_PENALTY = 1.5
/** The largest whole-number scale bestFit tries. */
export const MAX_SCALE = 8

/**
 * One hand-drawn master: `n` rows of `n` characters, top to bottom.
 * `a` is a solid pixel, `b` a dithered pixel (drawn only where (row + col) % 2 === phase), `.` empty.
 */
export interface PixelMaster {
  /** Which dithered pixels survive. Default 0; use 1 when 0 drops a pixel that matters. */
  phase?: 0 | 1
  rows: readonly string[]
}

export type PixelMasters = Partial<Record<MasterSize, PixelMaster>>

export interface PixelIconDefinition<Name extends string = string> {
  /** The Tabler icon name, verbatim: https://tabler.io/icons/icon/<name>. */
  name: Name
  group: PixelIconGroup
  masters: PixelMasters
}

/** Declares an icon and keeps its name as a literal type, so `PixelIconName` lists every icon. */
export function definePixelIcon<const Name extends string>(icon: PixelIconDefinition<Name>): PixelIconDefinition<Name> {
  return icon
}

/** Which master to draw and at which whole-number scale. */
export interface Fit {
  master: MasterSize
  scale: number
}

/** The masters an icon has, smallest first. */
export function availableMasters(masters: PixelMasters): MasterSize[] {
  return MASTER_SIZES.filter((n) => masters[n])
}

/**
 * The master and scale whose size n × s is closest to the cap height of `fontSize`, plus 1.5 for
 * each scale step above 1. Only the masters the icon has take part. On the type scale this gives
 * 12px: 9×1 · 14–18px: 11×1 · 20px: 7×2 · 24px: 9×2 · 28–32px: 11×2 · 48px: 11×3.
 */
export function bestFit(fontSize: number, masters?: PixelMasters): Fit {
  const target = fontSize * CAP_HEIGHT
  const sizes = masters ? availableMasters(masters) : [...MASTER_SIZES]
  let best: (Fit & { score: number }) | null = null
  for (const n of sizes.length ? sizes : MASTER_SIZES) {
    for (let s = 1; s <= MAX_SCALE; s++) {
      const score = Math.abs(n * s - target) + (s - 1) * SCALE_PENALTY
      if (!best || score < best.score) best = { master: n, scale: s, score }
    }
  }
  return { master: best!.master, scale: best!.scale }
}

/** The drawn master closest to `n` (the bigger one on a tie): where a forced master falls back to. */
export function nearestMaster(masters: PixelMasters, n: MasterSize): MasterSize {
  const sizes = availableMasters(masters)
  if (!sizes.length) return n
  return sizes.reduce((best, m) => {
    const d = Math.abs(m - n) - Math.abs(best - n)
    return d < 0 || (d === 0 && m > best) ? m : best
  })
}

/**
 * The fit for a font size, with an optional forced master and/or scale. A forced master the icon
 * lacks falls back to the nearest drawn one; a forced master without a scale takes the scale that
 * brings it closest to the cap height. Needs `fontSize` unless both master and scale are given.
 */
export function resolveFit(masters: PixelMasters, options: { fontSize?: number; master?: MasterSize; scale?: number }): Fit {
  const { fontSize = 16, master, scale } = options
  if (master !== undefined) {
    const n = nearestMaster(masters, master)
    return { master: n, scale: scale ?? Math.max(1, Math.round((fontSize * CAP_HEIGHT) / n)) }
  }
  const fit = bestFit(fontSize, masters)
  return scale === undefined ? fit : { master: fit.master, scale }
}

/** The master as on/off pixels, with the dither applied. */
export function pixels(master: PixelMaster): boolean[][] {
  const phase = master.phase ?? 0
  return master.rows.map((row, r) => Array.from(row, (k, c) => k === 'a' || (k === 'b' && (r + c) % 2 === phase)))
}

/** Each horizontal run of lit pixels, merged: what the SVG draws. */
export function pixelRuns(master: PixelMaster): { x: number; y: number; width: number }[] {
  const runs: { x: number; y: number; width: number }[] = []
  pixels(master).forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x++
        continue
      }
      let end = x
      while (end < row.length && row[end]) end++
      runs.push({ x, y, width: end - x })
      x = end
    }
  })
  return runs
}

/** The runs as one SVG path, one `M x y h w v 1 h -w z` box per run. */
export function pixelPath(master: PixelMaster): string {
  return pixelRuns(master)
    .map(({ x, y, width }) => `M${x} ${y}h${width}v1h-${width}z`)
    .join('')
}

/** The dithered pixels the dither removed: the faint dots of the debug grid. */
export function ditheredOut(master: PixelMaster): { x: number; y: number }[] {
  const lit = pixels(master)
  return master.rows.flatMap((row, y) => Array.from(row).flatMap((k, x) => (k === 'b' && !lit[y]![x] ? [{ x, y }] : [])))
}

/** What is wrong with an icon's data, as messages; empty when it is valid. */
export function validatePixelIcon(icon: PixelIconDefinition): string[] {
  const errors: string[] = []
  const name = icon.name
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) errors.push(`${name}: the name must be a Tabler icon name (lower case, hyphens)`)
  if (!PIXEL_ICON_GROUPS.includes(icon.group)) errors.push(`${name}: unknown group "${icon.group}"; add it to PIXEL_ICON_GROUPS`)
  if (!icon.masters[9] || !icon.masters[11]) errors.push(`${name}: the 9 and 11 masters are required`)
  for (const key of Object.keys(icon.masters)) {
    const n = Number(key)
    const master = icon.masters[n as MasterSize]
    if (!MASTER_SIZES.includes(n as MasterSize) || !master) {
      errors.push(`${name}: ${key} is not a master size (5, 7, 9 or 11)`)
      continue
    }
    if (master.phase !== undefined && master.phase !== 0 && master.phase !== 1) errors.push(`${name} ${n}: phase must be 0 or 1`)
    if (master.rows.length !== n) errors.push(`${name} ${n}: ${master.rows.length} rows, expected ${n}`)
    master.rows.forEach((row, r) => {
      if (row.length !== n) errors.push(`${name} ${n} row ${r}: ${row.length} characters, expected ${n}`)
      if (/[^ab.]/.test(row)) errors.push(`${name} ${n} row ${r}: only a, b and . are allowed`)
    })
    if (!master.rows.some((row) => /a/.test(row) || /b/.test(row))) errors.push(`${name} ${n}: the master is empty`)
  }
  return errors
}
