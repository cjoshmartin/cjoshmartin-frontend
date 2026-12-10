import { AsciiFluid } from '../ascii/AsciiFluid.tsx'
import { BracketLink } from './BracketLink.tsx'

/*
 * Sticky black header with the mint ASCII-fluid background (8px cells, pointer-driven) and a
 * centered row of bracket links. From app/components/layout/Nav.tsx + layout.module.css.
 */
export interface SiteHeaderProps {
  /** Nav items. Default Home, Portfolio, Blog. */
  links?: { title: string; href: string }[]
  /** href of the current page; that link renders active. */
  activeHref?: string
  /** Mint ASCII-fluid background (8px cells, reacts to the pointer). Default true. */
  showAscii?: boolean
  /** position: sticky; top: 0. Default true. */
  sticky?: boolean
}

const DEFAULT_LINKS = [
  { title: 'Home', href: '/' },
  { title: 'Portfolio', href: '/projects' },
  { title: 'Blog', href: '/blog' },
]

export function SiteHeader({ links = DEFAULT_LINKS, activeHref = '/', showAscii = true, sticky = true }: SiteHeaderProps) {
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
      }}
    >
      {showAscii && <AsciiFluid cellSize={8} animate={false} style={{ zIndex: -1 }} />}
      <nav style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        {links.map((l) => (
          <BracketLink key={l.href} title={l.title} href={l.href} active={l.href === activeHref} />
        ))}
      </nav>
    </header>
  )
}
