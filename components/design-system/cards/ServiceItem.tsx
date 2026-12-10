'use client'

import { useState, type ReactNode } from 'react'

import { WrapText } from '../content/WrapText.tsx'
import { SiteImage } from '../media/SiteImage.tsx'

/* Service row, from app/components/Services: 350px image beside a title, description and underlined link text; alternate rows flip sides. */
export interface ServiceItemProps {
  /** Makes the whole row a link. */
  href?: string
  /** Service name. */
  title: string
  /** Surface behind it: "mint" (default; black title underline) or "paper" (mint underline). */
  surface?: 'mint' | 'paper'
  /** A paragraph of text, or rich text (e.g. <RichText>), rendered as given. */
  description: ReactNode
  /** Underlined call to action, e.g. "Checkout examples of Web Development". */
  linkText?: string
  /** 350px wide image. */
  image?: string
  /** Alt text. */
  imageAlt?: string
  /** Image on the right (every other row). */
  reverse?: boolean
}

export function ServiceItem({ href, surface = 'mint', title, description, linkText, image, imageAlt = '', reverse = false }: ServiceItemProps) {
  const [hover, setHover] = useState(false)
  const body = (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ display: 'flex', flexDirection: reverse ? 'row-reverse' : 'row', flexWrap: 'wrap', padding: 'var(--space-4)', gap: 'var(--space-4)', userSelect: 'none', transform: href && hover ? 'scale(var(--scale-card-hover))' : 'none', transition: 'transform 0.2s ease-in-out' }}
    >
      {image && <SiteImage revealed={hover} src={image} alt={imageAlt} width={350} height={233} style={{ maxWidth: '100%', alignSelf: 'flex-start' }} />}
      <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <h3 style={{ margin: 0, textDecoration: 'underline', textUnderlineOffset: '0.2rem', textDecorationThickness: '0.1rem', textDecorationColor: surface === 'paper' ? 'var(--primary)' : 'var(--black)' }}><WrapText text={title} /></h3>
        {/* A string is one paragraph; rich text (RichText) brings its own blocks, which can't sit in a <p>. */}
        <div>{typeof description === 'string' ? <p style={{ margin: 0 }}>{description}</p> : description}</div>
        {href && linkText && <div style={{ textDecoration: 'underline' }}><p style={{ margin: 0 }}>{linkText}</p></div>}
      </div>
    </div>
  )
  return href ? <a href={href} style={{ color: 'var(--on-surface-light)', textDecoration: 'none' }}>{body}</a> : body
}
