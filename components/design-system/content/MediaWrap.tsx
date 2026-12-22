'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { SiteImage } from '../media/SiteImage.tsx'

import { fullMediaMaxWidth, isPortrait, mediaWrapHeight, shouldStack, sideMediaPixels, sideMediaWidth } from './mediaHeight.ts'

/*
 * Text that flows around an image or video, laid out line by line with Pretext's
 * layoutNextLineRange (github.com/chenglou/pretext): lines beside the media get the narrower
 * width, lines below get the full width. Same layouts the site's rich text had (Wagtail's
 * richtext-image left / right / full-width).
 *  - align "left" | "right": media floats to that side at `mediaWidth`, text wraps around it
 *  - align "full": media spans the column (at most `mediaMaxWidth`), text continues below; with no
 *    text, just the media (RichText's full-width images and videos)
 * Falls back to CSS float until Pretext and the font are ready.
 * Rich content (`children`: paragraphs with links, bold and so on, as RichText passes them) can't
 * be laid out line by line, so it always uses the CSS float (REP-242).
 * Sizes (MEDIAWRAP, mediaHeight.ts): portrait media (phone screenshots, vertical videos) is
 * PORTRAIT_MEDIA_WIDTH (300px) wide, beside text or full width, so the text inside stays readable.
 * Landscape media is at most SIDE_MEDIA_MAX_HEIGHT (400px) tall beside text, and a full-width
 * landscape image at most FULL_MEDIA_MAX_HEIGHT (550px), like full-width videos.
 * With rich content (shouldStack): on a wide column, landscape media whose text can't fill half its
 * height goes full width with the text below, and portrait media always stays beside its text. On
 * a phone, all of it goes full width above its text. That is
 * measured in the browser, so the server renders the wrap.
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
  text?: string
  /**
   * Rich content that flows around the media in place of `text` (left, right): paragraphs with
   * links and marks, as RichText renders them. Laid out with a CSS float, not Pretext, which only
   * measures plain text.
   */
  children?: ReactNode
  /** "left" | "right": media on that side, text wraps around it. "full": media spans the column, text below. */
  align?: 'left' | 'right' | 'full'
  /** "image" (dithered via SiteImage) or "video" (muted autoplay loop). */
  kind?: 'image' | 'video'
  src: string
  alt?: string
  caption?: string
  /** Media width: a fraction of the column (0–1, default 0.42) or px. Ignored for "full". */
  mediaWidth?: number
  /** Media height in px. Default 220. A video ignores it and takes its own aspect ratio, so the whole frame shows (full width: at most 550px tall). */
  mediaHeight?: number
  /** An image's height / width. Given, the image ignores mediaHeight and shows whole at that ratio instead of cropped. */
  mediaAspect?: number
  /** Gap between media and text, px. Default 24. */
  gap?: number
  /** Left/right: lines of text before the media starts, so text runs above, beside and below it. Default 0. */
  startLine?: number
  /** Full: a paragraph above the media (text is below). */
  textBefore?: string
  /** Dither dot color for images. */
  tone?: 'mint' | 'white'
  /** Video: show the player controls (play, pause, seek, full screen). Default false. */
  controls?: boolean
  /** Full: the widest the media gets, px, centered in the column (an image's own width, so it is never blown up). */
  mediaMaxWidth?: number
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
  tone,
  startLine = 0,
  textBefore,
  children,
  mediaAspect,
  controls = false,
  mediaMaxWidth,
}: MediaWrapProps) {
  const box = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const [flow, setFlow] = useState<Flow | null>(null)
  // Rich content only: the column width (and the media's aspect, as known then) at which the text
  // was too short to wrap the media, so it shows full width instead. Null: wrap (and measure).
  const [stack, setStack] = useState<{ width: number; aspect: number | undefined } | null>(null)
  // The video's height / width, read from its metadata, for the src it was read from.
  const [video, setVideo] = useState<{ src: string; aspect: number } | null>(null)
  const aspect = kind === 'video' && video?.src === src ? video.aspect : undefined
  // An image's height / width, when given: it then shows whole instead of cropped to mediaHeight.
  const imageAspect = kind === 'image' && mediaAspect && Number.isFinite(mediaAspect) && mediaAspect > 0 ? mediaAspect : undefined
  const rich = children !== undefined && children !== null
  // Left or right media's height / width, when known: caps it at SIDE_MEDIA_MAX_HEIGHT.
  const sideAspect = imageAspect ?? aspect
  const stacked = rich && align !== 'full' && stack !== null
  // Laid out like align "full": the column's width, the text below.
  const full = align === 'full' || stacked
  // A vertical video, once its size is known: PORTRAIT_MEDIA_WIDTH wide when full width, not letterboxed.
  const portraitVideo = kind === 'video' && isPortrait(aspect)
  const lines = flow && flow.key === flowKey(text, align, mediaWidth, mediaHeight, gap, caption, startLine, aspect, imageAspect) ? flow : null

  // The browser can read a video's size before React attaches onLoadedMetadata (the server-rendered
  // <video> starts loading at once), and the event then never reaches us: read it from the element
  // when it mounts. The element changes when the layout does (side to full width).
  const videoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      if (!el || el.readyState < 1 || !el.videoWidth || !el.videoHeight) return
      const read = el.videoHeight / el.videoWidth
      setVideo((v) => (v?.src === src && v.aspect === read ? v : { src, aspect: read }))
    },
    [src],
  )

  useEffect(() => {
    let cancelled = false
    let ro: ResizeObserver | undefined
    if (align === 'full' || rich) return
    const boxEl = box.current
    const probeEl = probe.current
    if (!boxEl || !probeEl) return
    const key = flowKey(text, align, mediaWidth, mediaHeight, gap, caption, startLine, aspect, imageAspect)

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
        const mw = sideMediaPixels(W, mediaWidth, sideAspect)
        const mh = imageAspect ? Math.round(mw * imageAspect) : mediaWrapHeight({ kind, align, width: mw, mediaHeight, aspect })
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
  }, [text, align, kind, mediaWidth, mediaHeight, gap, caption, startLine, aspect, imageAspect, sideAspect, rich])

  // Rich content beside the media: measure the text against the media after layout, and show the
  // media full width when the text is too short to fill it (shouldStack). Measured again when the
  // column's width or the media's aspect changes (stacked: wrap again and re-measure) or the wrap's height does (a
  // video's size arrives, fonts load).
  useLayoutEffect(() => {
    if (!rich || align === 'full') return
    const boxEl = box.current
    if (!boxEl) return
    let frame = 0
    const measure = () => {
      const columnWidth = boxEl.clientWidth
      if (stack !== null) {
        // Decided for another width, or before the media's size arrived (a video's metadata): wrap
        // again and re-measure.
        if (columnWidth !== stack.width || sideAspect !== stack.aspect) setStack(null)
        return
      }
      const floated = boxEl.firstElementChild
      if (!floated) return
      const top = boxEl.getBoundingClientRect().top
      const mediaHeight = floated.getBoundingClientRect().height
      let textHeight = 0
      for (const el of Array.from(boxEl.children).slice(1)) textHeight = Math.max(textHeight, el.getBoundingClientRect().bottom - top)
      if (shouldStack({ columnWidth, textHeight, mediaHeight, aspect: sideAspect })) setStack({ width: columnWidth, aspect: sideAspect })
    }
    measure()
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    })
    ro.observe(boxEl)
    let cancelled = false
    void document.fonts?.ready.then(() => {
      if (!cancelled) measure()
    })
    return () => {
      cancelled = true
      ro.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [rich, align, stack, sideAspect])

  // `h` "auto": the video's own height at width `w` (the CSS-float fallback, before Pretext measures).
  const media = (w: number | string, h: number | 'auto') => (
    <figure
      style={{
        margin: full ? '0 auto' : 0,
        width: w,
        // Full: an image at most its own width, and portrait media PORTRAIT_MEDIA_WIDTH wide or
        // landscape at most FULL_MEDIA_MAX_HEIGHT tall. A landscape video keeps the column's width (letterboxed).
        maxWidth: full ? (kind === 'video' ? (portraitVideo ? fullMediaMaxWidth(mediaMaxWidth, aspect) : mediaMaxWidth) : fullMediaMaxWidth(mediaMaxWidth, imageAspect)) : undefined,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {kind === 'video' ? (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop
          muted
          playsInline
          controls={controls}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const { videoWidth, videoHeight } = e.currentTarget
            if (videoWidth > 0 && videoHeight > 0) setVideo({ src, aspect: videoHeight / videoWidth })
          }}
          style={
            full && portraitVideo
              ? // Full, portrait: PORTRAIT_MEDIA_WIDTH wide (the figure's max width), the whole frame, no letterbox.
                { display: 'block', width: '100%', height: 'auto', maxHeight: 'none', background: '#000' }
              : full
              ? // Full: the column's width, at most 550px tall, and always the whole frame (a phone
                // recording is letterboxed, never cropped), as the site's body videos always were.
                { display: 'block', width: '100%', height: 'auto', maxHeight: 550, objectFit: 'contain', background: '#000' }
              : // maxHeight: app/globals.css caps every video at 550px, which would crop a tall side video
                // back down and leave the text wrapping around space the video no longer fills.
                { display: 'block', width: '100%', height: h, maxHeight: 'none', objectFit: 'cover', background: '#000' }
          }
        ></video>
      ) : imageAspect && h === 'auto' ? (
        // Whole, at its own aspect ratio (the CSS float, before or instead of Pretext).
        <SiteImage src={src} alt={alt} width="100%" height="auto" style={{ aspectRatio: `1 / ${imageAspect}` }} tone={tone} treatment="photo" />
      ) : (
        <SiteImage src={src} alt={alt} width="100%" height={h === 'auto' ? mediaHeight : h} tone={tone} treatment="photo" />
      )}
      {caption && (
        <figcaption style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', lineHeight: '22px' }}>{caption}</figcaption>
      )}
    </figure>
  )

  if (full) {
    return (
      // --code-white-space: code in the text below full-width media scrolls, as code does outside a
      // wrap; CodeBlock only wraps its long lines (wrapLongLines) beside the media.
      <div ref={box} style={{ display: 'flex', flexDirection: 'column', gap, '--code-white-space': 'pre' } as CSSProperties}>
        {textBefore && align === 'full' && <p style={{ margin: 0 }}>{textBefore}</p>}
        {media('100%', imageAspect || kind === 'video' ? 'auto' : mediaHeight)}
        {/* Rich content in one box: `gap` separates it from the media, and its paragraphs and code keep their own spacing (1rem), as beside the media. */}
        {rich ? <div>{children}</div> : text ? <p style={{ margin: 0 }}>{text}</p> : null}
      </div>
    )
  }

  const left = align === 'left'
  if (rich) {
    // Rich content: a CSS float, contained (flow-root) so the media never hangs into what follows.
    return (
      <div ref={box} style={{ display: 'flow-root' }}>
        <div style={{ float: align, width: sideMediaWidth(mediaWidth, sideAspect), margin: left ? `0 ${gap}px 8px 0` : `0 0 8px ${gap}px` }}>
          {media('100%', kind === 'video' || imageAspect ? 'auto' : mediaHeight)}
        </div>
        {children}
      </div>
    )
  }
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
            {media(sideMediaWidth(mediaWidth, sideAspect), kind === 'video' || imageAspect ? 'auto' : mediaHeight)}
          </span>
          {text}
        </div>
      )}
    </div>
  )
}
