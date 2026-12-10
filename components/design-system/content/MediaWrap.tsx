'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { SiteImage } from '../media/SiteImage.tsx'

import { mediaWrapHeight } from './mediaHeight.ts'

/*
 * Text that flows around an image or video, laid out line by line with Pretext's
 * layoutNextLineRange (github.com/chenglou/pretext): lines beside the media get the narrower
 * width, lines below get the full width. Same layouts the site's rich text had (Wagtail's
 * richtext-image left / right / full-width).
 *  - align "left" | "right": media floats to that side at `mediaWidth`, text wraps around it
 *  - align "full": media spans the column, text continues below
 * Falls back to CSS float until Pretext and the font are ready.
 * Pretext is the npm package @chenglou/pretext, loaded on first use.
 */
type Pretext = typeof import('@chenglou/pretext')
let libPromise: Promise<Pretext> | undefined
const getLib = (): Promise<Pretext> => (libPromise ??= import('@chenglou/pretext'))

/**
 * Text that wraps around an image or video (left, right) or sits below it (full), laid out with Pretext.
 */
export interface MediaWrapProps {
  /** Paragraph text that flows around the media. */
  text: string
  /** "left" | "right": media on that side, text wraps around it. "full": media spans the column, text below. */
  align?: 'left' | 'right' | 'full'
  /** "image" (dithered via SiteImage) or "video" (muted autoplay loop). */
  kind?: 'image' | 'video'
  src: string
  alt?: string
  caption?: string
  /** Media width: a fraction of the column (0–1, default 0.42) or px. Ignored for "full". */
  mediaWidth?: number
  /** Media height in px. Default 220. A video beside text (left, right) ignores it and takes its own aspect ratio, so the whole frame shows. */
  mediaHeight?: number
  /** Gap between media and text, px. Default 24. */
  gap?: number
  /** Left/right: lines of text before the media starts, so text runs above, beside and below it. Default 0. */
  startLine?: number
  /** Full: a paragraph above the media (text is below). */
  textBefore?: string
  /** Dither dot color for images. */
  tone?: 'mint' | 'white'
}

interface FlowLine {
  text: string
  beside: boolean
  y: number
}

interface Flow {
  /** The props this layout was computed for, so a stale layout is never shown. */
  key: string
  out: FlowLine[]
  lh: number
  mw: number
  /** Media height in px (a side video's comes from its aspect ratio). */
  mh: number
  mediaTop: number
  mediaBottom: number
}

function flowKey(...parts: Array<string | number | undefined>): string {
  return JSON.stringify(parts)
}

export function MediaWrap({
  text = '',
  align = 'left',
  kind = 'image',
  src,
  alt = '',
  caption,
  mediaWidth = 0.42,
  mediaHeight = 220,
  gap = 24,
  tone = 'mint',
  startLine = 0,
  textBefore,
}: MediaWrapProps) {
  const box = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const [flow, setFlow] = useState<Flow | null>(null)
  // The video's height / width, read from its metadata, for the src it was read from.
  const [video, setVideo] = useState<{ src: string; aspect: number } | null>(null)
  const aspect = kind === 'video' && video?.src === src ? video.aspect : undefined
  const lines = flow && flow.key === flowKey(text, align, mediaWidth, mediaHeight, gap, caption, startLine, aspect) ? flow : null

  useEffect(() => {
    let cancelled = false
    let ro: ResizeObserver | undefined
    if (align === 'full') return
    const boxEl = box.current
    const probeEl = probe.current
    if (!boxEl || !probeEl) return
    const key = flowKey(text, align, mediaWidth, mediaHeight, gap, caption, startLine, aspect)

    void (async () => {
      let P: Pretext
      try {
        P = await getLib()
      } catch {
        return
      }
      const cs = getComputedStyle(probeEl)
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const lh = cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight)
      try {
        await document.fonts.load(font, text)
      } catch {
        // Measure with whatever font is available.
      }
      if (cancelled) return
      const prepared = P.prepareWithSegments(text, font)
      const run = () => {
        const W = Math.floor(boxEl.clientWidth)
        const mw = Math.round(mediaWidth <= 1 ? W * mediaWidth : mediaWidth)
        const mh = mediaWrapHeight({ kind, align, width: mw, mediaHeight, aspect })
        // Even spacing: the same `gap` above, beside and below the media.
        const mediaTop = startLine > 0 ? startLine * lh + gap : 0
        const mediaBottom = mediaTop + mh + (caption ? 28 : 0)
        const narrow = W - mw - gap
        const out: FlowLine[] = []
        let cursor = { segmentIndex: 0, graphemeIndex: 0 }
        let y = 0
        const bandTop = mediaTop - (startLine > 0 ? gap : 0)
        for (let guard = 0; guard < 400; guard++) {
          // Beside the media while there's at least half a line of media left; then jump straight to
          // one gap below the caption, so the space under the media matches the space beside it.
          const beside = y + lh > bandTop && y < mediaBottom && mediaBottom - y > lh * 0.5 && narrow > 80
          if (!beside && y > bandTop && y < mediaBottom + gap) y = mediaBottom + gap
          // Pretext 1.0 takes (prepared, maxWidth, start); older builds took (prepared, start, maxWidth).
          const range = P.layoutNextLineRange(prepared, beside ? narrow : W, cursor)
          if (!range) break
          if (range.end.segmentIndex === cursor.segmentIndex && range.end.graphemeIndex === cursor.graphemeIndex) break
          out.push({ text: P.materializeLineRange(prepared, range).text, beside, y })
          cursor = range.end
          y += lh
        }
        if (!cancelled) setFlow({ key, out, lh, mw, mh, mediaTop, mediaBottom })
      }
      run()
      ro = new ResizeObserver(run)
      ro.observe(boxEl)
    })()

    return () => {
      cancelled = true
      ro?.disconnect()
    }
  }, [text, align, kind, mediaWidth, mediaHeight, gap, caption, startLine, aspect])

  // `h` "auto": the video's own height at width `w` (the CSS-float fallback, before Pretext measures).
  const media = (w: number | string, h: number | 'auto') => (
    <figure style={{ margin: 0, width: w, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {kind === 'video' ? (
        <video
          src={src}
          autoPlay
          loop
          muted
          playsInline
          onLoadedMetadata={(e) => {
            const { videoWidth, videoHeight } = e.currentTarget
            if (videoWidth > 0 && videoHeight > 0) setVideo({ src, aspect: videoHeight / videoWidth })
          }}
          // maxHeight: app/globals.css caps every video at 550px, which would crop a tall side video
          // back down and leave the text wrapping around space the video no longer fills.
          style={{ display: 'block', width: '100%', height: h, maxHeight: 'none', objectFit: 'cover', background: '#000' }}
        ></video>
      ) : (
        <SiteImage src={src} alt={alt} width="100%" height={h === 'auto' ? mediaHeight : h} tone={tone} treatment="photo" />
      )}
      {caption && (
        <figcaption style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', lineHeight: '22px' }}>{caption}</figcaption>
      )}
    </figure>
  )

  if (align === 'full') {
    return (
      <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap }}>
        {textBefore && <p style={{ margin: 0 }}>{textBefore}</p>}
        {media('100%', mediaHeight)}
        <p style={{ margin: 0 }}>{text}</p>
      </div>
    )
  }

  const left = align === 'left'
  const side: CSSProperties = left ? { left: 0 } : { right: 0 }
  return (
    <div ref={box} style={{ position: 'relative' }}>
      <span ref={probe} aria-hidden="true" style={{ position: 'absolute', visibility: 'hidden' }}>
        x
      </span>
      {lines ? (
        <>
          <div style={{ position: 'absolute', top: lines.mediaTop, ...side }}>{media(lines.mw, lines.mh)}</div>
          <p
            style={{
              margin: 0,
              position: 'relative',
              height: Math.max(lines.out.length ? lines.out[lines.out.length - 1].y + lines.lh : 0, lines.mediaBottom),
            }}
            aria-label={text}
          >
            {lines.out.map((l, i) => (
              <span
                key={i}
                aria-hidden="true"
                style={{ position: 'absolute', top: l.y, left: left && l.beside ? lines.mw + gap : 0, whiteSpace: 'pre' }}
              >
                {l.text}
              </span>
            ))}
          </p>
        </>
      ) : (
        // Before Pretext has measured: a CSS float. A <div>, not the export's <p>, because a <p>
        // can't hold the <figure> (the browser would split it and React would fail to hydrate).
        <div style={{ margin: 0 }}>
          <span style={{ float: align, margin: left ? `0 ${gap}px 8px 0` : `0 0 8px ${gap}px` }}>
            {media(mediaWidth <= 1 ? mediaWidth * 100 + '%' : mediaWidth, kind === 'video' ? 'auto' : mediaHeight)}
          </span>
          {text}
        </div>
      )}
    </div>
  )
}
