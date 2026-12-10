'use client'

import { useState } from 'react'

/* "<<< Go back" link, from app/blog/[slug]/GoBackLink: sticky at the top-left, underlined text on a black chip, grows on hover. */
export interface BackLinkProps {
  /** Where to go back to. Default "/projects". */
  href?: string
  /** Default "<<< Go back". */
  label?: string
  /** Stick to the top while scrolling. Default true; the site turns it off below 1200px. */
  sticky?: boolean
}

export function BackLink({ href = '/projects', label = '<<< Go back', sticky = true }: BackLinkProps) {
  const [hover, setHover] = useState(false)
  return (
    <div style={{ position: sticky ? 'sticky' : 'static', top: 0, zIndex: 4, display: 'flex', alignItems: 'center', paddingTop: 'var(--space-8)', paddingLeft: 'var(--space-8)' }}>
      <a
        href={href}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{ paddingTop: '0.7rem', display: 'inline-block', transform: hover ? 'scale(1.05)' : 'none', transition: 'transform var(--duration-fast) var(--ease-standard)' }}
      >
        <u style={{ backgroundColor: 'var(--background)', padding: 'var(--space-4)' }}>{label}</u>
      </a>
    </div>
  )
}
