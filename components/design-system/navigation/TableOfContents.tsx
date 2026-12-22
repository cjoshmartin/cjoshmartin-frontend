'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

import { PixelIcon } from '../icons/PixelIcon.tsx'
import { currentHeading, READING_LINE } from './currentHeading.ts'
import { outlinePath, outlineTree, type OutlineNode } from './outlineTree.ts'

/*
 * Blog post outline, from OutlineGenerator in app/blog/[slug]/page.tsx: a sticky 300px column beside
 * the post. Drawn as a file tree, like `tree` in a terminal: "On this page" is the root, and 1px gray
 * lines branch to each heading, with sub-headings one step in under theirs. The last heading of each
 * list closes its line with a corner (└). Hover or keyboard focus fills a heading mint with black
 * text and lights its branch. A long outline scrolls inside the column instead of running off screen.
 *
 * `collapsible`: sub-headings start hidden. A heading that has them gets a 9px [+] box where its
 * branch meets the trunk, like a classic tree view; the box toggles them ([−] when open). Following
 * a heading's link opens its sub-headings too.
 *
 * `followScroll`: the heading being read is filled mint (aria-current), and the sections it sits in
 * have mint text and branches, so the path down to it lights up. With `collapsible`, those sections
 * open by themselves as the reader scrolls into them and close again when the reader leaves, unless
 * the reader opened one by hand.
 */
export interface TableOfContentsProps {
  /** Headings in order. Each one nests under the nearest heading before it with a lower level (1–6, default 2); skipped levels don't add depth. */
  headings: { id: string; title: string; level?: number }[]
  /** Sticky offset in px. Default 100. */
  top?: number
  /** Start with sub-headings hidden, with a [+] / [−] box on each heading that has them. Default false: everything shows. */
  collapsible?: boolean
  /** Highlight the heading being read as the page scrolls, and open its section when collapsible. Default false. */
  followScroll?: boolean
  /** Force the current heading, for documentation. Without it, followScroll finds it on the page. */
  activeId?: string
}

type Heading = TableOfContentsProps['headings'][number]

/* Row metrics, in px. A row is 2px + one 21px line (14px × 1.5) + 2px, so its middle is 12.5px down. */
const ROW_PAD_Y = 2
const ROW_HEIGHT = ROW_PAD_Y * 2 + 21
/** Where the branch meets the row: a 1px line from 12px to 13px, centered on the first line. */
const BRANCH_Y = 12
/** Length of the line from the trunk to a heading, and the space after it. */
const BRANCH = 14
const BRANCH_GAP = 6
/** A sub-list's trunk sits 4px in from its parent heading's text (the text has 4px padding). */
const TRUNK_INSET = 8
/** The [+] / [−] box: 9px square, centered on the pixel where the branch leaves the trunk (x 0, y 12). */
const BOX = 9
/** The toggle button around the box: from 10px left of the trunk to the heading, one row tall, a bigger target than the box. */
const TOGGLE_LEFT = -10
const TOGGLE_WIDTH = -TOGGLE_LEFT + BRANCH + BRANCH_GAP

const LINE = '1px solid var(--gray-4)'
const FAST = 'var(--duration-fast) var(--ease-standard)'

// Hover, focus and the reading position can't be inline styles, so they are classes here. The colors
// they change (link text and fill, branch line, toggle box) live only in these rules: an inline color
// would win over them. The path, current-heading and hover rules have the same specificity, so the
// later one wins: path, then current heading, then hover and focus.
const STYLES =
  `.ds-toc-link{color:var(--foreground);transition:background-color ${FAST},color ${FAST}}` +
  '.ds-toc-link:visited{color:var(--foreground)}' +
  `.ds-toc-branch{border-top:${LINE};transition:border-color ${FAST}}` +
  // The sections the current heading sits in, and the current heading's own branch.
  '.ds-toc [data-toc-path]>.ds-toc-link{color:var(--mint)}' +
  '.ds-toc [data-toc-path]>.ds-toc-branch{border-top-color:var(--mint)}' +
  '.ds-toc .ds-toc-link[aria-current]{background-color:var(--primary);color:var(--primary-foreground)}' +
  '.ds-toc .ds-toc-link:hover,.ds-toc .ds-toc-link:focus-visible{background-color:var(--primary);color:var(--primary-foreground);outline:none}' +
  '.ds-toc-item:has(>.ds-toc-link:hover,>.ds-toc-link:focus-visible,>.ds-toc-toggle:hover,>.ds-toc-toggle:focus-visible)>.ds-toc-branch{border-top-color:var(--mint)}' +
  '.ds-toc-toggle{cursor:pointer;outline:none}' +
  `.ds-toc-box{border:${LINE};background-color:var(--background);color:var(--foreground);transition:background-color ${FAST},border-color ${FAST},color ${FAST}}` +
  '[data-toc-path]>.ds-toc-toggle>.ds-toc-box{border-color:var(--mint);color:var(--mint)}' +
  '.ds-toc-toggle:hover>.ds-toc-box,.ds-toc-toggle:focus-visible>.ds-toc-box{border-color:var(--primary);background-color:var(--primary);color:var(--primary-foreground)}'

const list: CSSProperties = { listStyle: 'none', margin: `0 0 0 ${TRUNK_INSET}px`, padding: 0 }
const row: CSSProperties = { display: 'inline-block', maxWidth: '100%', padding: `${ROW_PAD_Y}px var(--space-1)`, overflowWrap: 'anywhere' }
const toggleButton: CSSProperties = { position: 'absolute', left: TOGGLE_LEFT, top: 0, width: TOGGLE_WIDTH, height: ROW_HEIGHT, margin: 0, padding: 0, border: 0, background: 'none' }
const toggleBox: CSSProperties = { position: 'absolute', left: -TOGGLE_LEFT - (BOX - 1) / 2, top: BRANCH_Y - (BOX - 1) / 2, width: BOX, height: BOX, boxSizing: 'border-box' }

interface Tree {
  /** Prefix for the sub-lists' ids (aria-controls), unique per outline. */
  uid: string
  collapsible: boolean
  /** The current heading, if any. */
  active: string | null
  /** The current heading and the sections it sits in. */
  path: ReadonlySet<string>
  isOpen: (id: string) => boolean
  setOpen: (id: string, open: boolean) => void
  /** Following a link opens its sub-headings, unless followScroll will. */
  openOnLink: boolean
}

function Branches({ nodes, tree, id: listId, hidden }: { nodes: OutlineNode<Heading>[]; tree: Tree; id?: string; hidden?: boolean }) {
  return (
    <ul id={listId} hidden={hidden} style={list}>
      {nodes.map(({ heading: { id, title }, children }, index) => {
        const last = index === nodes.length - 1
        const toggles = tree.collapsible && children.length > 0
        const open = tree.isOpen(id)
        const subId = `${tree.uid}-${id}`
        return (
          <li key={id} className="ds-toc-item" data-toc-path={tree.path.has(id) ? '' : undefined} style={{ position: 'relative', paddingLeft: BRANCH + BRANCH_GAP }}>
            {/* The trunk: on down to the next sibling (├), or stopping at this branch on the last one (└). */}
            <span
              aria-hidden
              data-toc-trunk={last ? 'last' : 'through'}
              style={{ position: 'absolute', left: 0, top: 0, ...(last ? { height: BRANCH_Y + 1 } : { bottom: 0 }), borderLeft: LINE }}
            />
            <span
              aria-hidden
              className="ds-toc-branch"
              style={{ position: 'absolute', left: 0, top: BRANCH_Y, width: BRANCH }}
            />
            {toggles && (
              <button
                type="button"
                className="ds-toc-toggle"
                aria-expanded={open}
                aria-controls={subId}
                aria-label={`Sub-headings of ${title}`}
                onClick={() => tree.setOpen(id, !open)}
                style={toggleButton}
              >
                <span aria-hidden className="ds-toc-box" style={toggleBox}>
                  <PixelIcon name={open ? 'minus' : 'plus'} master={5} scale={1} style={{ display: 'block', margin: 1 }} />
                </span>
              </button>
            )}
            <a
              href={'#' + id}
              className="ds-toc-link"
              aria-current={tree.active === id ? 'location' : undefined}
              style={row}
              onClick={toggles && tree.openOnLink ? () => tree.setOpen(id, true) : undefined}
            >
              {title}
            </a>
            {children.length > 0 && <Branches nodes={children} tree={tree} id={toggles ? subId : undefined} hidden={toggles && !open} />}
          </li>
        )
      })}
    </ul>
  )
}

/** The id of the heading being read, measured on scroll and resize (once per frame). null when off. */
function useCurrentHeading(ids: readonly string[], enabled: boolean): string | null {
  const [current, setCurrent] = useState<string | null>(null)
  const key = ids.join('\n')
  useEffect(() => {
    if (!enabled) return
    const headingIds = key.split('\n')
    let frame = 0
    const measure = () => {
      frame = 0
      const tops = headingIds.flatMap((id) => {
        const element = document.getElementById(id)
        return element ? [{ id, top: element.getBoundingClientRect().top }] : []
      })
      const viewportHeight = window.innerHeight
      const atBottom = window.scrollY + viewportHeight >= document.documentElement.scrollHeight - 2
      setCurrent(currentHeading(tops, { line: READING_LINE, viewportHeight, atBottom }))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key, enabled])
  return enabled ? current : null
}

export function TableOfContents({ headings = [], top = 100, collapsible = false, followScroll = false, activeId }: TableOfContentsProps) {
  const uid = useId()
  const column = useRef<HTMLDivElement>(null)
  // Sections the reader opened or closed by hand. A hand-closed one only stays closed while the
  // reader is in it: after the current heading changes, the path opens again.
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set())
  const [closed, setClosed] = useState<{ at: string | null; ids: ReadonlySet<string> }>(() => ({ at: null, ids: new Set() }))
  const scrolled = useCurrentHeading(
    headings.map(({ id }) => id),
    followScroll && activeId === undefined,
  )
  const active = activeId ?? scrolled
  const nodes = outlineTree(headings)
  const path = new Set(outlinePath(nodes, active))
  const closedHere = closed.at === active ? closed.ids : new Set<string>()

  // Keep the current heading in view when the outline scrolls inside its column.
  useEffect(() => {
    const box = column.current
    const link = box?.querySelector<HTMLElement>('[aria-current]')
    if (!box || !link) return
    const boxRect = box.getBoundingClientRect()
    const linkRect = link.getBoundingClientRect()
    if (linkRect.top < boxRect.top) box.scrollTop -= boxRect.top - linkRect.top + ROW_HEIGHT
    else if (linkRect.bottom > boxRect.bottom) box.scrollTop += linkRect.bottom - boxRect.bottom + ROW_HEIGHT
  }, [active])

  if (headings.length < 1) return null

  const tree: Tree = {
    uid,
    collapsible,
    active,
    path,
    openOnLink: !followScroll,
    isOpen: (id) => !collapsible || opened.has(id) || (path.has(id) && !closedHere.has(id)),
    setOpen: (id, open) => {
      setOpened((current) => {
        const next = new Set(current)
        if (open) next.add(id)
        else next.delete(id)
        return next
      })
      const ids = new Set(closedHere)
      if (open) ids.delete(id)
      else ids.add(id)
      setClosed({ at: active, ids })
    },
  }

  return (
    <nav aria-label="On this page" className="ds-toc">
      <style>{STYLES}</style>
      <div
        ref={column}
        style={{
          width: 300,
          boxSizing: 'border-box',
          position: 'sticky',
          top,
          maxHeight: `calc(100vh - ${top}px)`,
          overflowY: 'auto',
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--gray-3) transparent',
          // 16px on the left leaves room for the toggle buttons, which start 10px left of the top-level trunk.
          padding: '0 var(--space-4) var(--space-4)',
          fontSize: 'var(--text-body)',
          lineHeight: 'var(--leading-body)',
          backgroundColor: 'color-mix(in srgb, var(--background) 85%, transparent)',
        }}
      >
        {/* The tree's root. The nav's aria-label already names it, so screen readers skip this copy. */}
        <div aria-hidden style={{ ...row, color: 'var(--gray-5)' }}>
          On this page
        </div>
        <Branches nodes={nodes} tree={tree} />
      </div>
    </nav>
  )
}
