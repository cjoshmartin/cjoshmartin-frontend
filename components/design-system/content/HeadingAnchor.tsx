'use client'

import { useState, type ReactNode } from 'react'

/**
 * The link inside a RichText heading: the heading's text, then a "#" that fades in on hover, linking
 * to the heading's own id. The only part of RichText that runs in the browser.
 */
export function HeadingAnchor({ id, children }: { id: string; children: ReactNode }) {
  const [hover, setHover] = useState(false)
  return (
    <a href={'#' + id} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ color: 'inherit', textDecoration: 'none', cursor: 'pointer' }}>
      <span>{children}</span>
      <span style={{ opacity: hover ? 1 : 0, transition: 'opacity 0.3s ease-in-out' }}> #</span>
    </a>
  )
}
