'use client'

import { useState } from 'react'

import { WrapText } from '../content/WrapText.tsx'
import { SiteLink } from '../navigation/SiteLink.tsx'
import { SiteImage } from '../media/SiteImage.tsx'
import { DEFAULT_IMAGE, DEFAULT_IMAGE_ALT } from './defaultImage.ts'
import { minutesLabel } from './readTime.ts'

/* Blog list card, from app/blog/_compoents/BlogListItem: a mint block linking to the post, image left, title, minutes + date, intro, white "Read More". */
export interface PostCardProps {
  /** Post URL. A site path ("/blog/…") is a next/link (client-side navigation). */
  href?: string
  /** Post title (capitalized). */
  title: string
  /** Reading time. */
  minutes: number
  /** Formatted like "July 23, 2025". */
  date: string
  /** Summary paragraph. */
  intro: string
  /** 480 × 320 image; falls back to the default stock photo. */
  image?: string
  /** Alt text. */
  imageAlt?: string
}

export function PostCard({ href = '#', title, minutes, date, intro, image, imageAlt }: PostCardProps) {
  const [hover, setHover] = useState(false)
  return (
    <SiteLink href={href} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-8)', padding: 'var(--space-8)', backgroundColor: 'var(--surface-mint)', color: 'var(--on-surface-light)' }}>
      <SiteImage revealed={hover} src={image || DEFAULT_IMAGE} alt={image ? imageAlt || '' : DEFAULT_IMAGE_ALT} width={480} height={320} style={{ maxWidth: '100%' }} />
      <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
        <div>
          <h2 style={{ margin: 0, fontWeight: 'var(--font-weight-medium)', textTransform: 'capitalize', textDecoration: 'underline', textUnderlineOffset: '0.2rem', textDecorationThickness: '0.1rem', textDecorationColor: 'var(--black)' }}><WrapText text={title} /></h2>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <small>{minutesLabel(minutes)}</small>
            <small>{date}</small>
          </div>
          <p style={{ margin: 0 }}>{intro}</p>
        </div>
        <span style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', height: 32, padding: '0 10px', backgroundColor: 'var(--white)', color: 'var(--black)', fontWeight: 'var(--font-weight-medium)' }}>Read More</span>
      </div>
    </SiteLink>
  )
}
