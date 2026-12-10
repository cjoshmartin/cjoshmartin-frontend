import { Fragment, type CSSProperties } from 'react'

import { DitheredImage } from '../media/DitheredImage.tsx'
import { sameOriginImageUrl } from '../media/imageSrc.ts'
import { IMAGE_STYLE } from '../media/imageStyle.ts'

/*
 * Portrait in a 4px/6px black frame, from app/components/Testimonial/TestimonialCard.
 * With a photo: drawn with the house dither (Floyd–Steinberg, 1px, mint or white dots on black);
 * hover or touch reveals the photo. Without a photo: falls back to the stored ASCII art rows.
 */
export interface AsciiPortraitProps {
  /** Photo to dither. Sanity CDN photos load through the site's own origin (media/imageSrc.ts). */
  photoUrl?: string
  alt?: string
  /** Dot color: picked from the block around the portrait by default (white on mint, mint on white), or "mint" or "white". */
  tone?: 'mint' | 'white'
  /** Crop focus. Default "50% 30%" (faces sit high). */
  position?: string
  /** Frame size: px, or any CSS length. Testimonials use 208 × 200 (and grow to 300 wide on the home page). */
  width?: number | string
  height?: number | string
  /** Fallback only: rows of [character, hex color] pairs from the testimonial-ascii-art function. */
  rows?: [string, string][][]
  /** Fallback only: 8px with -2px letter spacing. */
  fontSize?: number
  letterSpacing?: number
}

export function AsciiPortrait({ rows = [], photoUrl, alt = '', width = 208, height = 200, tone, position = '50% 30%', fontSize = 8, letterSpacing = -2 }: AsciiPortraitProps) {
  const frame: CSSProperties = { position: 'relative', minWidth: width, width, height, borderWidth: '4px 6px', borderStyle: 'solid', borderColor: 'var(--black)', backgroundColor: 'var(--black)', boxSizing: 'border-box', overflow: 'hidden', flexShrink: 0 }
  if (photoUrl) {
    return (
      <div style={frame}>
        {IMAGE_STYLE === 'dither'
          ? <DitheredImage src={photoUrl} alt={alt} width="100%" height="100%" tone={tone} position={position} />
          // eslint-disable-next-line @next/next/no-img-element -- the plain-photo switch shows the same source the dither reads
          : <img src={sameOriginImageUrl(photoUrl)} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: position, display: 'block' }} />}
      </div>
    )
  }
  return (
    <div style={frame}>
      <div aria-hidden="true" data-nosnippet="" style={{ fontFamily: 'var(--font-mono)', fontSize, letterSpacing, lineHeight: 1.5, whiteSpace: 'nowrap' }}>
        {rows.map((row, r) => (
          <div key={r}>
            {/* The generator's pretty-printed markup leaves a space between characters; that is what fills the frame. */}
            {row.map(([ch, c], i) => <Fragment key={i}><span style={{ color: c }}>{ch}</span>{i < row.length - 1 ? ' ' : ''}</Fragment>)}
          </div>
        ))}
      </div>
    </div>
  )
}
