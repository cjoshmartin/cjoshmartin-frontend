'use client'

import { useState } from 'react'

/* Filter tag, from app/projects/__components/Tags.tsx: "React Native(2)" on black; active is mint with black text; hover grows to 1.1. */
export interface TagProps {
  /** Tag name. */
  label: string
  /** Number of matching items, shown in parentheses. */
  count?: number
  /** Selected: mint fill, black text. */
  active?: boolean
  /** Filter URL. */
  href?: string
  /** Click handler (prevents navigation). */
  onClick?: () => void
}

export function Tag({ label, count, active = false, href, onClick }: TagProps) {
  const [hover, setHover] = useState(false)
  return (
    <a
      href={href || '#'}
      onClick={onClick ? (e) => { e.preventDefault(); onClick() } : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-block', padding: 'var(--space-2)', whiteSpace: 'nowrap',
        backgroundColor: active ? 'var(--primary)' : 'var(--background)',
        color: active ? 'var(--primary-foreground)' : 'var(--color-link)',
        transform: hover ? 'scale(var(--scale-link-hover))' : 'none',
        transition: 'transform var(--duration-fast) var(--ease-standard)',
      }}
    >
      {label}{count != null ? '(' + count + ')' : ''}
    </a>
  )
}
