import type { CSSProperties, ReactNode } from 'react'

import { silkscreen } from './fonts.ts'
import './tokens.css'

interface DesignSystemRootProps {
  children: ReactNode
  className?: string
  style?: CSSProperties
}

/**
 * Turns the design system on for everything inside it: the tokens in tokens.css (scoped to
 * `[data-design-system]`, so the rest of the site keeps app/globals.css), the element defaults
 * (black page, white IBM Plex Mono text, Silkscreen h1–h3, mint links) and the Silkscreen font.
 * The components in this folder expect to be rendered inside it.
 */
export function DesignSystemRoot({ children, className, style }: DesignSystemRootProps) {
  return (
    <div data-design-system="" className={[silkscreen.variable, className].filter(Boolean).join(' ')} style={style}>
      {children}
    </div>
  )
}
