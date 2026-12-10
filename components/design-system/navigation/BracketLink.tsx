'use client'

import { useState, type CSSProperties } from 'react'

/*
 * Bracket link, from cjoshmartin-frontend app/components/layout/Nav.tsx (NavLink) and
 * app/components/intro/DesktopIntro.tsx (ClickableLink).
 *  - variant "nav": [Title] on black. Hover → mint background, black text, scale 1.1.
 *    Active → no brackets, mint background, black text.
 *  - variant "inline": [ link ] with the brackets outside the anchor, for text and light surfaces.
 */
export interface BracketLinkProps {
  /** Link text, without brackets. */
  title: string
  href?: string
  /** "nav": padded block link, used in the header. "inline": [ link ] inside text. Default "nav". */
  variant?: 'nav' | 'inline'
  /** Current page. Drops the brackets and sits on mint. Nav only. */
  active?: boolean
  /** Render with the visited color. */
  visited?: boolean
  /** Force a state for documentation. */
  state?: 'default' | 'hover' | 'active' | 'visited'
  /** Inline links on mint or white surfaces use the teal link tokens. */
  onLight?: boolean
  /** Open in a new tab. */
  external?: boolean
  style?: CSSProperties
}

export function BracketLink({
  title,
  href = '#',
  variant = 'nav',
  active = false,
  visited = false,
  state,
  onLight = false,
  external = false,
  style,
}: BracketLinkProps) {
  const [hovered, setHovered] = useState(false)
  const isHover = state ? state === 'hover' : hovered
  const isActive = state ? state === 'active' : active
  const isVisited = state ? state === 'visited' : visited
  const target = external ? '_blank' : undefined
  const rel = external ? 'noopener noreferrer' : undefined

  if (variant === 'inline') {
    const color = onLight
      ? isVisited ? 'var(--color-link-visited-on-light)' : 'var(--color-link-on-light)'
      : isVisited ? 'var(--color-link-visited)' : 'var(--color-link)'
    return (
      <span style={style}>
        [ <a href={href} target={target} rel={rel} style={{ color }}>{title}</a> ]
      </span>
    )
  }

  const lit = isActive || isHover
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'inline-block',
        cursor: 'pointer',
        padding: 'var(--space-2)',
        backgroundColor: lit ? 'var(--primary)' : 'var(--background)',
        color: lit ? 'var(--primary-foreground)' : isVisited ? 'var(--color-link-visited)' : 'var(--color-link)',
        transform: isHover ? 'scale(var(--scale-link-hover))' : 'none',
        transition: 'transform var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard)',
        ...style,
      }}
    >
      {isActive ? title : '[' + title + ']'}
    </a>
  )
}
