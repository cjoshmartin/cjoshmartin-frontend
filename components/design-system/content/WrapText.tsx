'use client'

import { useEffect, useRef, useState } from 'react'

/*
 * Text wrapping with Pretext (github.com/chenglou/pretext): measures lines with the browser's own
 * font engine, without DOM reflow, so wrapping can be decided before paint.
 * Place it inside any element; it reads the element's font and width.
 *  - mode "balance": lines of even length, no lone last word (titles)
 *  - mode "clamp":   at most `lines` lines, the last one ends in "…" (intros)
 *  - mode "shrink":  hugs the widest line instead of the full width (chips, labels)
 * Until Pretext and the font load, the text renders normally, so nothing breaks if it can't.
 * Pretext is the npm package @chenglou/pretext, loaded on first use.
 */
type Pretext = typeof import('@chenglou/pretext')
let libPromise: Promise<Pretext> | undefined
const getLib = (): Promise<Pretext> => (libPromise ??= import('@chenglou/pretext'))

function transform(text: string, tt: string): string {
  if (tt === 'uppercase') return text.toUpperCase()
  if (tt === 'lowercase') return text.toLowerCase()
  if (tt === 'capitalize') return text.replace(/(^|\s)(\S)/g, (_m, s: string, c: string) => s + c.toUpperCase())
  return text
}

/**
 * Text wrapping measured with Pretext: balanced titles, clamped intros with "…", shrink-wrapped labels.
 */
export interface WrapTextProps {
  /** Plain text to lay out. */
  text: string
  /** "balance" (default): even lines, no lone last word. "clamp": at most `lines` lines ending in "…". "shrink": hug the widest line. */
  mode?: 'balance' | 'clamp' | 'shrink'
  /** Line limit for "clamp". Default 3. */
  lines?: number
}

interface Laid {
  text: string
  maxWidth?: number
}

/** Identifies the props a layout was computed for, so a stale layout is never shown. */
function layoutKey(text: string, mode: string, lines: number): string {
  return mode + '\u0000' + lines + '\u0000' + text
}

export function WrapText({ text = '', mode = 'balance', lines = 3 }: WrapTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [laid, setLaid] = useState<(Laid & { key: string }) | null>(null)
  // Until Pretext has laid out these exact props, the text renders as is.
  const out: Laid = laid && laid.key === layoutKey(text, mode, lines) ? laid : { text, maxWidth: undefined }

  useEffect(() => {
    let cancelled = false
    let ro: ResizeObserver | undefined
    const el = ref.current
    if (!el || !text) return
    const key = layoutKey(text, mode, lines)
    const setOut = (next: Laid) => {
      if (!cancelled) setLaid({ key, ...next })
    }

    void (async () => {
      let P: Pretext
      try {
        P = await getLib()
      } catch {
        return
      }
      const cs = getComputedStyle(el)
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const fontSize = parseFloat(cs.fontSize)
      const lh = cs.lineHeight === 'normal' ? fontSize * 1.2 : parseFloat(cs.lineHeight)
      const ls = parseFloat(cs.letterSpacing) || 0
      const shown = transform(text, cs.textTransform)
      try {
        await document.fonts.load(font, shown)
      } catch {
        // Measure with whatever font is available.
      }
      if (cancelled) return
      const opts = ls ? { letterSpacing: ls } : undefined
      // Clamping needs each line's text, so it prepares with segments; the other modes only measure.
      const segmented = mode === 'clamp' ? P.prepareWithSegments(shown, font, opts) : null
      const prepared = segmented ?? P.prepare(shown, font, opts)

      const run = () => {
        const parent = el.parentElement
        if (!parent) return
        const pcs = getComputedStyle(parent)
        const W = Math.floor(parent.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight))
        if (W <= 0) return
        if (mode === 'balance') {
          const { lineCount } = P.measureLineStats(prepared, W)
          if (lineCount < 2) return setOut({ text, maxWidth: undefined })
          let lo = 1
          let hi = W
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1
            if (P.measureLineStats(prepared, mid).lineCount > lineCount) lo = mid
            else hi = mid
          }
          return setOut({ text, maxWidth: Math.min(W, hi + 1) })
        }
        if (mode === 'shrink') {
          let maxW = 0
          P.walkLineRanges(prepared, W, (line) => {
            if (line.width > maxW) maxW = line.width
          })
          return setOut({ text, maxWidth: Math.min(W, Math.ceil(maxW)) })
        }
        if (mode === 'clamp' && segmented) {
          const { lines: laidLines } = P.layoutWithLines(segmented, W, lh)
          if (laidLines.length <= lines) return setOut({ text, maxWidth: undefined })
          const keep = laidLines.slice(0, lines).map((l) => l.text)
          let last = keep[lines - 1].replace(/\s+$/, '')
          while (last.length && P.measureNaturalWidth(P.prepare(last + '…', font, opts)) > W) {
            last = last.slice(0, -1).replace(/\s+$/, '')
          }
          keep[lines - 1] = last + '…'
          return setOut({ text: keep.join(' ').replace(/\s+/g, ' '), maxWidth: undefined })
        }
      }
      run()
      ro = new ResizeObserver(run)
      if (el.parentElement) ro.observe(el.parentElement)
    })()

    return () => {
      cancelled = true
      ro?.disconnect()
    }
  }, [text, mode, lines])

  return (
    <span
      ref={ref}
      title={mode === 'clamp' && out.text !== text ? text : undefined}
      style={{ display: 'block', maxWidth: out.maxWidth, overflowWrap: 'break-word' }}
    >
      {out.text}
    </span>
  )
}
