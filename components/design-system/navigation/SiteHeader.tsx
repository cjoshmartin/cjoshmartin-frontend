import type { CSSProperties } from 'react'
import { AsciiFluid } from '../ascii/AsciiFluid.tsx'
import { BracketLink } from './BracketLink.tsx'

/*
 * Sticky black header with the mint ASCII-fluid background (8px cells, pointer-driven) and a
 * centered row of bracket links. From app/components/layout/Nav.tsx + layout.module.css, which it
 * replaced in REP-242.
 */
export interface SiteHeaderLink {
  title: string
  href: string
  /** Renders this link active. When set, it wins over `activeHref`, so more than one rule can decide (the site matches on the path). */
  active?: boolean
}

export interface SiteHeaderProps {
  /** Nav items. Default Home, Portfolio, Blog. */
  links?: SiteHeaderLink[]
  /** href of the current page; that link renders active. Ignored for links that set `active`. */
  activeHref?: string
  /** Mint ASCII-fluid background (8px cells, reacts to the pointer). Default true. */
  showAscii?: boolean
  /** position: sticky; top: 0. Default true. */
  sticky?: boolean
  /** Overrides on the <header>, e.g. a full-bleed width inside a narrower column. */
  style?: CSSProperties
}

const DEFAULT_LINKS: SiteHeaderLink[] = [
  { title: 'Home', href: '/' },
  { title: 'Portfolio', href: '/projects' },
  { title: 'Blog', href: '/blog' },
]

// The nav slides down 20px and fades in when the page loads (layout.module.css navFadeIn).
const NAV_FADE_IN = '@keyframes ds-nav-fade-in{from{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:translateY(0)}}'

export function SiteHeader({ links = DEFAULT_LINKS, activeHref = '/', showAscii = true, sticky = true, style }: SiteHeaderProps) {
  return (
    <header
      style={{
        position: sticky ? 'sticky' : 'relative',
        top: 0,
        zIndex: 4,
        isolation: 'isolate',
        backgroundColor: 'var(--background)',
        padding: 'var(--space-8) var(--space-8) var(--space-4)',
        fontSize: 'var(--text-h3)',
        overflow: 'hidden',
        ...style,
      }}
    >
      <style>{NAV_FADE_IN}</style>
      {showAscii && <AsciiFluid cellSize={8} animate={false} style={{ zIndex: -1 }} />}
      <nav
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          animation: 'ds-nav-fade-in var(--duration-base) var(--ease-out)',
        }}
      >
        {links.map((l) => (
          <BracketLink key={l.href} title={l.title} href={l.href} active={l.active ?? l.href === activeHref} />
        ))}
      </nav>
    </header>
  )
}
