'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleXmark } from '@fortawesome/free-solid-svg-icons'

/* "Clear Filters", from app/projects/ClearFilters.tsx: white block, black text, big circle-x icon. Only shown when a filter is set. */
export interface ClearFiltersButtonProps {
  /** Default "/projects". */
  href?: string
  /** Click handler (prevents navigation). */
  onClick?: () => void
}

// It slides down 20px and fades in, 0.2s after it appears (the old ClearFilters' framer-motion entrance).
// The slide uses `translate`, not `transform`, so the hover scale still applies once it has played.
const FADE_IN = '@keyframes ds-clear-filters-in{from{opacity:0;translate:0 -20px}to{opacity:1;translate:0 0}}'

export function ClearFiltersButton({ href = '/projects', onClick }: ClearFiltersButtonProps) {
  const [hover, setHover] = useState(false)
  return (
    <>
      <style>{FADE_IN}</style>
      <a
        href={href}
        onClick={onClick ? (e) => { e.preventDefault(); onClick() } : undefined}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-4)', backgroundColor: 'var(--surface-paper)', color: 'var(--on-surface-light)', animation: 'ds-clear-filters-in var(--duration-base) var(--ease-out) 200ms both', transform: hover ? 'scale(1.02)' : 'none', transition: 'transform var(--duration-fast) var(--ease-standard)' }}
      >
        <FontAwesomeIcon icon={faCircleXmark} style={{ fontSize: '2rem' }} aria-hidden="true" />
        Clear Filters
      </a>
    </>
  )
}
