'use client'

import { useState } from 'react'

/** The Motion block's link: 150ms to mint, scaled 1.1. From the export's preview/Foundations.jsx. */
export function HoverDemo() {
  const [h, setH] = useState(false)
  return (
    <a
      href="#motion"
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        display: 'inline-block',
        padding: 8,
        background: h ? 'var(--mint)' : '#000',
        color: h ? '#000' : 'var(--color-link)',
        transform: h ? 'scale(1.1)' : 'none',
        transition: 'all 150ms ease',
      }}
    >
      [Hover me]
    </a>
  )
}
