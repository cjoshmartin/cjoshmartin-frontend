'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'

import { WrapText } from '../content/WrapText.tsx'
import { SiteImage } from '../media/SiteImage.tsx'
import { DEFAULT_IMAGE, DEFAULT_IMAGE_ALT } from './defaultImage.ts'

/*
 * Portfolio list card, from app/projects/__components/ProjectListingItem: client projects are mint,
 * personal projects are white. The image carries a label: "Read More..." or "View Project Website ↗".
 */
export interface ProjectCardProps {
  /** Project page, or the project website when external. */
  href?: string
  /** Project name. */
  title: string
  /** client = mint, personal = white. */
  kind?: 'client' | 'personal'
  /** No case study: links out and labels the image "View Project Website". */
  external?: boolean
  /** Reading time of the case study. */
  minutes?: number
  /** Client name. */
  client?: string
  /** e.g. ["Mobile"]. */
  mediums?: string[]
  /** e.g. ["React Native", "SWR"]. */
  technologies?: string[]
  /** Summary. */
  intro?: string
  /** 480 × 320 thumbnail. */
  image?: string
  /** Alt text. */
  imageAlt?: string
}

function ImageLabel({ external }: { external: boolean }) {
  return (
    <p style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', margin: 0, padding: 8, backgroundColor: 'rgb(0 0 0 / 0.8)', color: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-2)', fontWeight: 'var(--font-weight-bold)' }}>
      {external ? <>View Project Website <FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" /></> : 'Read More...'}
    </p>
  )
}

export function ProjectCard({ href = '#', title, kind = 'client', external = false, minutes, client, mediums = [], technologies = [], intro, image, imageAlt }: ProjectCardProps) {
  const [hover, setHover] = useState(false)
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', padding: 'var(--space-8)', backgroundColor: kind === 'personal' ? 'var(--surface-paper)' : 'var(--surface-mint)', color: 'var(--on-surface-light)', transform: hover ? 'scale(var(--scale-card-hover))' : 'none', transition: 'transform var(--duration-base) var(--ease-standard)' }}
    >
      <div style={{ position: 'relative', flexShrink: 0, maxWidth: '100%' }}>
        <SiteImage revealed={hover} src={image || DEFAULT_IMAGE} alt={image ? imageAlt || '' : DEFAULT_IMAGE_ALT} width={480} height={320} style={{ maxWidth: '100%' }} />
        <ImageLabel external={external} />
      </div>
      <div style={{ flex: '1 1 260px', minWidth: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <h2 style={{ margin: 0, textDecoration: 'underline', textUnderlineOffset: '0.2rem', textDecorationThickness: '0.1rem', textDecorationColor: kind === 'personal' ? 'var(--primary)' : 'var(--black)' }}><WrapText text={title} /></h2>
          {!external && minutes != null && <small>read in {minutes < 1 ? 'less than 1' : minutes} minute{minutes > 1 ? 's' : ''}</small>}
          {client && <h3 style={{ margin: 0, fontWeight: 'var(--font-weight-regular)' }}>Client: {client}</h3>}
          <h4 style={{ margin: 0 }}>Medium: {mediums.join(', and ')}</h4>
          <h5 style={{ margin: 0 }}>Technologies: {technologies.join(', ')}</h5>
        </div>
        <p>{intro}</p>
      </div>
    </a>
  )
}
