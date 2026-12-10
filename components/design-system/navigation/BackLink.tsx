'use client'

import { useState, type CSSProperties } from 'react'

/* "<<< Go back" link, from app/blog/[slug]/GoBackLink: sticky at the top-left, underlined text on a black chip, grows on hover. */
export interface BackLinkProps {
  /** Where to go back to. Default "/projects". */
  href?: string
  /** Default "<<< Go back". */
  label?: string
  /** Stick to the top while scrolling. Default true. "desktop": only from 1200px up; below that it scrolls away and drops its top padding, as the site's project pages do. */
  sticky?: boolean | 'desktop'
}

// sticky="desktop": inline styles can't hold a media query, so the sticky rule is a class here.
const DESKTOP_STICKY = '.ds-back-link-desktop-sticky{position:static}@media (min-width:1200px){.ds-back-link-desktop-sticky{position:sticky;top:0;z-index:4;padding-top:var(--space-8)}}'

export function BackLink({ href = '/projects', label = '<<< Go back', sticky = true }: BackLinkProps) {
  const [hover, setHover] = useState(false)
  const desktopOnly = sticky === 'desktop'
  const position: CSSProperties = desktopOnly ? {} : { position: sticky ? 'sticky' : 'static', top: 0, zIndex: 4, paddingTop: 'var(--space-8)' }
  return (
    <div className={desktopOnly ? 'ds-back-link-desktop-sticky' : undefined} style={{ ...position, display: 'flex', alignItems: 'center', paddingLeft: 'var(--space-8)' }}>
      {desktopOnly && <style>{DESKTOP_STICKY}</style>}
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
