import type { CSSProperties, ReactNode } from 'react'
import { stegaClean } from '@sanity/client/stega'

import { AsciiPortrait } from '../ascii/AsciiPortrait.tsx'

/*
 * Testimonial card, from app/components/Testimonial/TestimonialCard: white block, dithered portrait
 * (Floyd–Steinberg, 1px) that reveals the photo on hover, then "Name // Job title // Relationship" above the quote.
 */
export interface TestimonialProps {
  /** Section heading, e.g. "What People Have To Say,". */
  title?: string
  /** First name. */
  firstName: string
  /** Last name. */
  lastName: string
  /** e.g. "Partner @ NextMe". */
  jobTitle: string
  /** e.g. "Client" (capitalized). */
  relationship: string
  /** Profile URL on the name. */
  link?: string
  /** The quote. */
  body: ReactNode
  /** Fallback ASCII rows, used only when there is no photo. */
  art?: [string, string][][]
  /** Portrait dot color: picked from the block around it by default (white on mint, mint on white), or "mint" or "white". */
  tone?: 'mint' | 'white'
  /** Photo: dithered in the frame, revealed on hover. */
  photo?: string
  /** The photo's alt text. Default: the person's name. */
  photoAlt?: string
  /** /screen hides the portrait and the job title. */
  hideImage?: boolean
  /**
   * Use more of a wide screen (the home and project pages): past tablet width the portrait grows from 208px to
   * 300px and the group from 44rem to 60rem, so the quote gets its full 630px column. Default false.
   */
  wide?: boolean
  /**
   * On screens 1024px and wider, where the portrait's center goes: a CSS length from the card's left
   * edge. The home page passes the center of its "What People Have To Say," heading, so the
   * portrait sits right under it and the quote follows. Narrower screens keep the centered group.
   */
  portraitCenter?: string
}

/**
 * The widest the portrait-and-text group gets: its width inside a 768px (tablet) screen, where the
 * portrait sits right beside the quote. Wider screens center the group in the white block.
 */
const TESTIMONIAL_ROW_MAX = '44rem'

/** `wide`: the group's cap, room for the 300px portrait, the gap and the 630px quote. */
const TESTIMONIAL_ROW_MAX_WIDE = '60rem'

/**
 * `wide`: the portrait's width, 208px up to a 768px screen, then growing with the screen to 300px
 * at 1280px. Its height keeps the 208 × 200 frame's shape.
 */
const WIDE_PORTRAIT_WIDTH = 'clamp(208px, calc(208px + (100vw - 768px) * 0.18), 300px)'
const WIDE_PORTRAIT_HEIGHT = `calc(${WIDE_PORTRAIT_WIDTH} * 200 / 208)`

/**
 * `portraitCenter`: from 1024px the group starts at the left, padded so the portrait's center lands
 * on --ds-portrait-center (measured from the card's edge; the card and the white block's padding
 * are 2 × --space-4). !important, to win over the row's inline centering.
 */
const PORTRAIT_CENTER_CSS = '@media (min-width: 1024px){[data-testimonial-row][data-portrait-center]{max-width:none!important;justify-content:flex-start!important;padding-left:max(0px,calc(var(--ds-portrait-center) - 2 * var(--space-4) - var(--ds-portrait-w) / 2))}}'

/**
 * The default alt text, the person's name. Without stega: in Draft Mode each name carries its own
 * invisible Visual Editing marker, and joined in an attribute they'd be read out and confuse the
 * overlay.
 */
function nameAlt(firstName: string, lastName: string): string {
  return [stegaClean(firstName), stegaClean(lastName)].filter(Boolean).join(' ')
}

export function Testimonial({ title, firstName, lastName, jobTitle, relationship, link, body, art = [], photo, photoAlt, tone, hideImage = false, wide = false, portraitCenter }: TestimonialProps) {
  const sep = <h3 style={{ margin: 0 }}>{'//'}</h3>
  const portraitWidth = wide ? WIDE_PORTRAIT_WIDTH : '208px'
  const anchored = portraitCenter != null && !hideImage
  return (
    <div style={{ width: '100%', padding: 'var(--space-4)', color: 'var(--black)' }}>
      {title && <h2 style={{ margin: 0, paddingLeft: 'var(--space-4)' }}>{title}</h2>}
      {/* A white block wherever it sits (the home page, a project page on black): teal links, as on every light surface.
          Centered, so the portrait sits in the middle when the card stacks on a narrow screen. */}
      {/* Padded, so the portrait and the text never touch the block's edge, even where the
          block sits straight on the black page (project pages). */}
      <div data-surface="paper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 250, padding: 'var(--space-4)', boxSizing: 'border-box', backgroundColor: 'var(--surface-paper)', color: 'var(--on-surface-light)' }}>
        {/* The portrait and the text as one group, at most TESTIMONIAL_ROW_MAX wide and centered: on
            wide screens they stay together as they sit at tablet width, instead of the portrait
            drifting to the block's left edge. */}
        {anchored && <style>{PORTRAIT_CENTER_CSS}</style>}
        <div
          data-testimonial-row=""
          {...(anchored ? { 'data-portrait-center': '' } : {})}
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-8)', width: '100%', boxSizing: 'border-box', maxWidth: wide ? TESTIMONIAL_ROW_MAX_WIDE : TESTIMONIAL_ROW_MAX, ...(anchored ? { '--ds-portrait-center': portraitCenter, '--ds-portrait-w': portraitWidth } : {}) } as CSSProperties}
        >
          {!hideImage && <AsciiPortrait rows={art} photoUrl={photo} tone={tone} alt={photoAlt || nameAlt(firstName, lastName)} {...(wide ? { width: WIDE_PORTRAIT_WIDTH, height: WIDE_PORTRAIT_HEIGHT } : {})} />}
          <div style={{ flex: '1 1 320px', ...(wide ? { maxWidth: 630 } : {}), display: 'flex', flexDirection: 'column-reverse', justifyContent: 'center', alignItems: 'center', margin: 'var(--space-4) 0' }}>
            <div style={{ minHeight: 110, maxWidth: 630 }}>{body}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', maxWidth: hideImage ? 'initial' : wide ? 630 : 450 }}>
              <h3 style={{ margin: 0 }}><a href={link} target="_blank" rel="noopener noreferrer">{firstName} {lastName}</a></h3>
              {sep}
              {!hideImage && <><h3 style={{ margin: 0 }}>{jobTitle}</h3>{sep}</>}
              <h3 style={{ margin: 0, maxWidth: '15rem', textTransform: 'capitalize' }}>{relationship}</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
