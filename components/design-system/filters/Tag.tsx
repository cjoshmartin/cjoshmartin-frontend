'use client'

import { useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'

/*
 * Filter tag, from app/projects/__components/Tags.tsx: "React Native(2)" on black; active is mint with black text; hover grows to 1.1.
 * With an href it is a next/link, so choosing a filter is a client-side navigation, as on the old site.
 * With neither href nor onClick it is a plain label (a <span>): the same look, no hover, not a link,
 * as the medium and technology names on a project page.
 */
export interface TagProps {
  /** Tag name. */
  label: string
  /** Number of matching items, shown in parentheses. */
  count?: number
  /** Selected: mint fill, black text. */
  active?: boolean
  /** Filter URL, followed with a client-side navigation (next/link). */
  href?: string
  /** Click handler (prevents navigation). Without href and onClick the tag is a non-interactive label. */
  onClick?: () => void
}

export function Tag({ label, count, active = false, href, onClick }: TagProps) {
  const [hover, setHover] = useState(false)
  const look: CSSProperties = {
    display: 'inline-block', padding: 'var(--space-2)', whiteSpace: 'nowrap',
    backgroundColor: active ? 'var(--primary)' : 'var(--background)',
    color: active ? 'var(--primary-foreground)' : 'var(--color-link)',
  }
  const text = label + (count != null ? '(' + count + ')' : '')
  if (!href && !onClick) {
    return <span style={look}>{text}</span>
  }
  const style: CSSProperties = {
    ...look,
    transform: hover ? 'scale(var(--scale-link-hover))' : 'none',
    transition: 'transform var(--duration-fast) var(--ease-standard)',
  }
  const props = {
    onClick: onClick ? (e: MouseEvent) => { e.preventDefault(); onClick() } : undefined,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style,
  }
  if (href) {
    return <Link href={href} {...props}>{text}</Link>
  }
  return <a href="#" {...props}>{text}</a>
}
