'use client'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'

import { PixelIcon } from '../icons/PixelIcon.tsx'

/*
 * Sources list for the end of a blog post (#sources), and Cite for the inline [n] markers.
 * Terminal table: [01] index in mint, title link, publisher line in gray, the domain on the
 * right, dashed rules between rows. Each row has an id (source-n) so Cite can jump to it, and
 * a "↩" back to the first citation in the text.
 */
const domain = (u: string): string => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
const pad = (n: number): string => String(n).padStart(2, '0')

/**
 * "github.com/owner/repo · file#L10" or "host/path" for display.
 * Short, readable location: "github.com/cjoshmartin/pokemon-mobile · app.json#L10", "docs.expo.dev/linking/ios-universal-links"
 */
export function shortUrl(u: string): string {
  try {
    const url = new URL(u)
    const host = url.hostname.replace(/^www\./, '')
    const parts = url.pathname.split('/').filter(Boolean)
    if (host === 'github.com' && parts.length >= 2) {
      const file = parts.length > 4 ? parts[parts.length - 1] + url.hash : ''
      return host + '/' + parts[0] + '/' + parts[1] + (file ? ' · ' + file : '')
    }
    const path = parts.join('/')
    return host + (path ? '/' + (path.length > 40 ? '…/' + parts[parts.length - 1] : path) : '') + url.hash
  } catch {
    return u
  }
}

/**
 * Sources list at the end of a blog post (#sources), plus Cite for inline [n] markers that jump to it.
 */
export interface SourceItem {
  title: string
  url: string
  /** Who published it, e.g. "Bluetooth SIG". */
  publisher?: string
  /** Short note on what it backs up. */
  note?: string
  /** false hides the "↩ back" back-link when nothing in the post cites it. */
  cited?: boolean
}

export interface SourcesProps {
  items: SourceItem[]
  /** Heading. Default "Sources". */
  title?: string
  /** Anchor id. Default "sources". */
  id?: string
}

export interface CiteProps {
  /** The source's number in the Sources list (1-based). */
  n: number
  /** false leaves out the id (cite-n) the source's "↩ back" jumps to: only a source's first citation has it. Default true. */
  backTarget?: boolean
}

export function Cite({ n, backTarget = true }: CiteProps) {
  return (
    <sup style={{ fontSize: '0.75em', lineHeight: 0 }}>
      <a id={backTarget ? 'cite-' + n : undefined} href={'#source-' + n} aria-label={'Source ' + n} style={{ color: 'var(--color-link)', textDecoration: 'none' }}>
        [{n}]
      </a>
    </sup>
  )
}

function Row({ item, n }: { item: SourceItem; n: number }) {
  const [hover, setHover] = useState(false)
  return (
    <li
      id={'source-' + n}
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr) auto',
        columnGap: 'var(--space-4)',
        rowGap: 2,
        padding: 'var(--space-3) 0',
        borderTop: '1px dashed var(--gray-3)',
        scrollMarginTop: 100,
      }}
    >
      <span style={{ color: 'var(--mint)', fontVariantNumeric: 'tabular-nums' }}>[{pad(n)}]</span>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          color: 'var(--foreground)',
          textDecoration: hover ? 'underline' : 'none',
          textUnderlineOffset: '0.2rem',
          textDecorationColor: 'var(--mint)',
          overflowWrap: 'anywhere',
        }}
      >
        {item.title}{' '}
        <FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" style={{ fontSize: '0.7em', color: 'var(--gray-5)' }} />
      </a>
      <span style={{ color: 'var(--gray-5)', fontSize: 'var(--text-caption)', whiteSpace: 'nowrap', alignSelf: 'baseline' }}>
        {domain(item.url)}
      </span>
      <span style={{ gridColumn: 2, color: 'var(--gray-5)', fontSize: 'var(--text-caption)' }}>
        {[item.publisher, item.note].filter(Boolean).join(' · ')}
      </span>
      {item.cited !== false ? (
        <a
          href={'#cite-' + n}
          aria-label={'Back to citation ' + n}
          style={{ gridColumn: 3, justifySelf: 'end', color: 'var(--gray-5)', fontSize: 'var(--text-caption)', textDecoration: 'none' }}
        >
          ↩ back
        </a>
      ) : (
        <span></span>
      )}
    </li>
  )
}

export function Sources({ items = [], title = 'Sources', id = 'sources' }: SourcesProps) {
  return (
    <section id={id} aria-labelledby={id + '-title'} style={{ margin: 'var(--space-8) 0 var(--space-4)', scrollMarginTop: 100 }}>
      <h2 id={id + '-title'} style={{ margin: '0 0 var(--space-3)' }}>
        <a href={'#' + id} style={{ color: 'inherit', textDecoration: 'none' }}>
          {title}
        </a>
      </h2>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderBottom: '1px dashed var(--gray-3)' }}>
        {items.map((item, i) => (
          <Row key={i} item={item} n={i + 1} />
        ))}
      </ol>
    </section>
  )
}

/*
 * LinkList: links inside the post body (docs to follow, "you can find the code here").
 * Mint arrow-right pixel icon as the marker, the title as the link, and the short URL in gray under it, so a bare URL never
 * has to be the link text. No numbers; these aren't citations.
 */

/** Links inside the post body: docs to follow, "you can find the code here". Title as the link, short URL under it. */
export interface LinkListProps {
  items: { title: string; url: string }[]
  /** Small gray label above, e.g. "Code". */
  label?: string
}

function LinkRow({ item }: { item: { title: string; url: string } }) {
  const [hover, setHover] = useState(false)
  return (
    <li>
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto minmax(0, 1fr)',
          columnGap: 'var(--space-3)',
          padding: 'var(--space-2) var(--space-3)',
          textDecoration: 'none',
          color: 'var(--foreground)',
          background: hover ? 'var(--gray-1)' : 'transparent',
          transition: 'background var(--duration-fast) var(--ease-standard)',
        }}
      >
        <span
          aria-hidden="true"
          style={{ color: 'var(--mint)', transform: hover ? 'translateX(2px)' : 'none', transition: 'transform var(--duration-fast) var(--ease-standard)' }}
        >
          <PixelIcon name="arrow-right" />
        </span>
        <span
          style={{
            textDecoration: 'underline',
            textUnderlineOffset: '0.2rem',
            textDecorationColor: hover ? 'var(--mint)' : 'var(--gray-3)',
            overflowWrap: 'anywhere',
          }}
        >
          {item.title}
        </span>
        <span style={{ gridColumn: 2, color: 'var(--gray-5)', fontSize: 'var(--text-caption)', overflowWrap: 'anywhere' }}>
          {shortUrl(item.url)}
        </span>
      </a>
    </li>
  )
}

export function LinkList({ items = [], label }: LinkListProps) {
  return (
    <div style={{ margin: '1rem 0', borderLeft: '1px dashed var(--gray-3)' }}>
      {label && (
        <div style={{ padding: '0 var(--space-3) var(--space-1)', color: 'var(--gray-5)', fontSize: 'var(--text-caption)' }}>{label}</div>
      )}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((it, i) => (
          <LinkRow key={i} item={it} />
        ))}
      </ul>
    </div>
  )
}
