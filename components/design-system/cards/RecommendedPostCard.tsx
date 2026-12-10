'use client'

import { useState } from 'react'

import { WrapText } from '../content/WrapText.tsx'
import { SiteImage } from '../media/SiteImage.tsx'
import { DEFAULT_IMAGE } from './defaultImage.ts'
import { minutesLabel } from './readTime.ts'

/* "Read next" card, from app/components/RecommendatedPost: 400 × 500 light-gray block, image on top, mint-underlined title, 5-line intro. */
export interface RecommendedPostCardProps {
  /** Post URL. */
  href?: string
  /** Post title, underlined in mint. */
  title: string
  /** Reading time. */
  minutes: number
  /** Clamped to 5 lines with CSS (the whole text stays in the page). */
  intro?: string
  /** Top-half image. */
  image?: string
}

/** Lines of intro shown; the rest is cut with "…". */
const INTRO_LINES = 5

export function RecommendedPostCard({ href = '#', title, minutes, intro, image }: RecommendedPostCardProps) {
  const [hover, setHover] = useState(false)
  return (
    <a
      href={href}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', width: 400, maxWidth: '100%', height: 500, padding: 'var(--space-4)', backgroundColor: 'var(--gray-7)', transform: hover ? 'scale(var(--scale-card-hover))' : 'none', transition: 'transform var(--duration-base) ease-in-out' }}
    >
      <div style={{ width: '100%', height: '50%', flexShrink: 0 }}>
        <SiteImage revealed={hover} src={image || DEFAULT_IMAGE} alt="" width="100%" height="100%" />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--black)', minHeight: 0 }}>
        <h3 style={{ margin: 0, textDecoration: 'underline', textUnderlineOffset: '0.2rem', textDecorationThickness: '0.1rem', textDecorationColor: 'var(--primary)' }}><WrapText text={title} /></h3>
        <small>read in {minutesLabel(minutes)}</small>
        {/* Clamped by CSS, not cut in JS (WrapText's clamp), so the whole intro, with its Visual
            Editing (stega) characters at the end, stays in the page. */}
        <p style={{ margin: 0, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: INTRO_LINES, lineClamp: INTRO_LINES, overflow: 'hidden', overflowWrap: 'break-word' }}>{intro}</p>
      </div>
    </a>
  )
}
