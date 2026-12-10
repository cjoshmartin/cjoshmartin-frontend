import type { ReactNode } from 'react'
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
}

/**
 * The default alt text, the person's name. Without stega: in Draft Mode each name carries its own
 * invisible Visual Editing marker, and joined in an attribute they'd be read out and confuse the
 * overlay.
 */
function nameAlt(firstName: string, lastName: string): string {
  return [stegaClean(firstName), stegaClean(lastName)].filter(Boolean).join(' ')
}

export function Testimonial({ title, firstName, lastName, jobTitle, relationship, link, body, art = [], photo, photoAlt, tone, hideImage = false }: TestimonialProps) {
  const sep = <h3 style={{ margin: 0 }}>{'//'}</h3>
  return (
    <div style={{ width: '100%', padding: 'var(--space-4)', color: 'var(--black)' }}>
      {title && <h2 style={{ margin: 0, paddingLeft: 'var(--space-4)' }}>{title}</h2>}
      {/* A white block wherever it sits (the home page, a project page on black): teal links, as on every light surface.
          Centered, so the portrait sits in the middle when the card stacks on a narrow screen. */}
      <div data-surface="paper" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-8)', minHeight: 250, backgroundColor: 'var(--surface-paper)', color: 'var(--on-surface-light)' }}>
        {!hideImage && <AsciiPortrait rows={art} photoUrl={photo} tone={tone} alt={photoAlt || nameAlt(firstName, lastName)} />}
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column-reverse', justifyContent: 'center', alignItems: 'center', margin: 'var(--space-4) 0' }}>
          <div style={{ minHeight: 110, maxWidth: 630 }}>{body}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', maxWidth: hideImage ? 'initial' : 450 }}>
            <h3 style={{ margin: 0 }}><a href={link} target="_blank" rel="noopener noreferrer">{firstName} {lastName}</a></h3>
            {sep}
            {!hideImage && <><h3 style={{ margin: 0 }}>{jobTitle}</h3>{sep}</>}
            <h3 style={{ margin: 0, maxWidth: '15rem', textTransform: 'capitalize' }}>{relationship}</h3>
          </div>
        </div>
      </div>
    </div>
  )
}
