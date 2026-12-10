'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'

import { WrapText } from '../content/WrapText.tsx'
import { SiteLink } from '../navigation/SiteLink.tsx'
import { SiteImage } from '../media/SiteImage.tsx'
import { DEFAULT_IMAGE, DEFAULT_IMAGE_ALT } from './defaultImage.ts'

/* Home page project tile, from app/components/PortfolioPreview/ProjectItem: 150px image in a 2px white frame, then name and small meta. */
export interface ProjectTileProps {
  /** Project page (a next/link: client-side navigation) or website. */
  href?: string
  /** Project name. */
  name: string
  /** Surface behind it: "mint" (default; black title underline) or "paper" (mint underline). */
  surface?: 'mint' | 'paper'
  /** Links to the website; adds the "View project website ↗" label. */
  external?: boolean
  /** Client name. */
  client?: string
  /** Mediums. */
  mediums?: string[]
  /** Technologies (italic). */
  technologies?: string[]
  /** Preview image, 150px tall. */
  image?: string
  /** Alt text. */
  imageAlt?: string
}

function TileLabel() {
  return (
    <p style={{ position: 'absolute', bottom: 0, width: '100%', margin: 0, padding: 8, backgroundColor: 'rgb(0 0 0 / 0.8)', color: 'var(--white)', display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 5, fontWeight: 'var(--font-weight-bold)' }}>
      View project website <FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" />
    </p>
  )
}

export function ProjectTile({ href = '#', name, surface = 'mint', external = false, client, mediums = [], technologies = [], image, imageAlt }: ProjectTileProps) {
  const [hover, setHover] = useState(false)
  return (
    <SiteLink
      href={href}
      target={external ? '_blank' : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ display: 'block', padding: 'var(--space-4)', color: 'var(--on-surface-light)', transform: hover ? 'scale(var(--scale-card-hover))' : 'none', transition: 'transform var(--duration-base) var(--ease-standard)' }}
    >
      <div style={{ position: 'relative' }}>
        <SiteImage revealed={hover} src={image || DEFAULT_IMAGE} alt={image ? imageAlt || '' : DEFAULT_IMAGE_ALT} width="100%" height={150} style={{ border: 'var(--border-frame) solid var(--white)', boxSizing: 'border-box' }} />
        {external && <TileLabel />}
      </div>
      <div style={{ padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <h3 style={{ margin: 0, textDecoration: 'underline', textUnderlineOffset: '0.2rem', textDecorationThickness: '0.1rem', textDecorationColor: surface === 'paper' ? 'var(--primary)' : 'var(--black)' }}><WrapText text={name} /></h3>
        {client && <small>{client}</small>}
        {mediums.length > 0 && <small>Medium: {mediums.join(', and ')}</small>}
        {technologies.length > 0 && <small><i>Technologies: {technologies.join(', ')}</i></small>}
      </div>
    </SiteLink>
  )
}
