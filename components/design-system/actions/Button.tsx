'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'

import { SiteLink } from '../navigation/SiteLink.tsx'

/*
 * Button, from components/ui/button.tsx (shadcn) as the site uses it:
 *  - primary: mint fill, black text (ResumeSection, CTASection)
 *  - secondary: white fill, black text ("Read More" on blog cards)
 *  - outline: black fill, gray border, white text ("See More Projects")
 * Square corners (--radius: 0). Renders a link when href is set: a next/link for a page of the site
 * (client-side navigation and prefetch), a plain <a> for other sites or a new tab (SiteLink.tsx).
 */
export interface ButtonProps {
  /** Label. Large buttons capitalize it. */
  children: ReactNode
  /** Default "primary". */
  variant?: 'primary' | 'secondary' | 'outline'
  /** default: 32px tall, 14px. lg: 36px tall, 18px. */
  size?: 'default' | 'lg'
  /** Renders a link styled as a button: a next/link for a site path ("/…"), else a plain <a>. */
  href?: string
  /** Link target. A target other than "_self" makes it a plain <a>. */
  target?: string
  /** Link rel, e.g. "noopener noreferrer" with target="_blank". */
  rel?: string
  /** The <button>'s type when there is no href. "submit" sends the form it sits in. Default "button". */
  type?: 'button' | 'submit' | 'reset'
  /** 50% opacity, no pointer events. */
  disabled?: boolean
  /** Click handler. */
  onClick?: () => void
  /** Overrides. */
  style?: CSSProperties
}

const VARIANTS = {
  primary: { bg: 'var(--primary)', fg: 'var(--primary-foreground)', hoverBg: 'color-mix(in srgb, var(--primary) 80%, transparent)', border: 'transparent' },
  secondary: { bg: 'var(--white)', fg: 'var(--black)', hoverBg: 'color-mix(in srgb, var(--white) 90%, transparent)', border: 'transparent' },
  outline: { bg: 'var(--background)', fg: 'var(--foreground)', hoverBg: 'var(--muted)', border: 'var(--border)' },
}

export function Button({ children, variant = 'primary', size = 'default', href, target, rel, type = 'button', disabled = false, onClick, style }: ButtonProps) {
  const [hover, setHover] = useState(false)
  const [press, setPress] = useState(false)
  const v = VARIANTS[variant]
  const lg = size === 'lg'
  const css: CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexShrink: 0,
    height: lg ? 36 : 32, padding: '0 10px',
    fontFamily: 'var(--font-mono)', fontSize: lg ? 'var(--text-button-lg)' : 'var(--text-14)', fontWeight: 'var(--font-weight-medium)',
    textTransform: lg ? 'capitalize' : 'none', whiteSpace: 'nowrap', textDecoration: 'none',
    backgroundColor: hover && !disabled ? v.hoverBg : v.bg, color: v.fg,
    border: '1px solid ' + v.border, borderRadius: 'var(--radius)',
    cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto',
    transform: press ? 'translateY(1px)' : 'none',
    transition: 'background-color var(--duration-fast) var(--ease-standard)',
    ...style,
  }
  const handlers = {
    onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => { setHover(false); setPress(false) },
    onMouseDown: () => setPress(true),
    onMouseUp: () => setPress(false),
  }
  if (href) {
    return <SiteLink href={href} target={target} rel={rel} style={css} {...handlers}>{children}</SiteLink>
  }
  return <button type={type} disabled={disabled} style={css} {...handlers}>{children}</button>
}
