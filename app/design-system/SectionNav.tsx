'use client'

import { useEffect, useRef, useState } from 'react'

import { activeSectionId } from './activeSection.ts'
import styles from './designSystem.module.css'

/*
 * The left nav of /design-system. As the reader scrolls, the link of the section on screen is
 * active (REP-278): a mint block with black text, and aria-current="location".
 */

export interface NavGroup {
  title: string
  sections: { id: string; title: string }[]
}

interface SectionNavProps {
  groups: NavGroup[]
  /** The link that is active before the page has been measured; the first section by default. */
  initialActive?: string
}

/** How far the page must scroll after a jump to a section before the scroll position decides again, in px. */
const JUMP_SLACK = 8

export function SectionNav({ groups, initialActive }: SectionNavProps) {
  const ids = groups.flatMap((group) => group.sections.map((section) => section.id))
  const [active, setActive] = useState(initialActive ?? ids[0])
  // A section the reader jumped to (a click, or a #hash). It stays active until they scroll on,
  // even when it is too near the bottom of the page for its top to reach the line.
  const jump = useRef<{ id: string; scrollY: number | null } | null>(null)
  const idsKey = ids.join(' ')

  useEffect(() => {
    const sectionIds = idsKey.split(' ')
    let frame = 0

    const update = () => {
      frame = 0
      const pinned = jump.current
      if (pinned) {
        // The jump's own scroll lands first; any scroll after that is the reader's.
        if (pinned.scrollY === null) pinned.scrollY = window.scrollY
        if (Math.abs(window.scrollY - pinned.scrollY) <= JUMP_SLACK) {
          setActive(pinned.id)
          return
        }
        jump.current = null
      }
      const tops = sectionIds.flatMap((id) => {
        const element = document.getElementById(id)
        return element ? [{ id, top: element.getBoundingClientRect().top }] : []
      })
      const root = document.documentElement
      const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 2
      const id = activeSectionId(tops, { atBottom })
      if (id) setActive(id)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      // A click already pinned its section; keep the scroll position it recorded.
      if (sectionIds.includes(id) && jump.current?.id !== id) jump.current = { id, scrollY: null }
      schedule()
    }

    onHash()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', onHash)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', onHash)
    }
  }, [idsKey])

  return (
    <nav className={styles.sidebar} aria-label="Design system sections">
      {/* A full page load, not <Link>: the root layout only decides whether to show the site's footer
          (lib/siteChrome.ts) when it renders, and a client-side navigation would not render it again. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={`${styles.link} ${styles.home}`} href="/">
        cjoshmartin.com
      </a>
      {groups.map((group) => (
        <div key={group.title} style={{ display: 'contents' }}>
          <span className={styles.group}>{group.title}</span>
          {group.sections.map((section) => (
            <a
              key={section.id}
              className={styles.link}
              href={`#${section.id}`}
              aria-current={section.id === active ? 'location' : undefined}
              onClick={() => {
                jump.current = { id: section.id, scrollY: null }
                setActive(section.id)
              }}
            >
              {section.title}
            </a>
          ))}
        </div>
      ))}
    </nav>
  )
}
