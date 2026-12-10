import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { DesignSystemRoot } from '@/components/design-system/DesignSystemRoot'
import { sanityFetch } from '@/sanity/lib/live'
import { DESIGN_SYSTEM_QUERY } from '@/sanity/lib/queries'
import { getSiteSettings } from '@/sanity/lib/siteSettings'

import { toDemoData } from './demoData'
import styles from './designSystem.module.css'
import { designSystemMetadata } from './metadata'
import { ActionsDemo } from './sections/ActionsDemo'
import { AsciiDemo } from './sections/AsciiDemo'
import { CardsDemo } from './sections/CardsDemo'
import { ContentDemo } from './sections/ContentDemo'
import { FeedbackDemo } from './sections/FeedbackDemo'
import { FiltersDemo } from './sections/FiltersDemo'
import { Colors, Spacing, Type } from './sections/Foundations'
import { MediaDemo } from './sections/MediaDemo'
import { NavigationDemo } from './sections/NavigationDemo'
import { TerminalFeel } from './sections/TerminalFeel'
import { TestimonialDemo } from './sections/TestimonialDemo'
import { TokenMap } from './sections/TokenMap'

/*
 * /design-system (REP-273): the whole design system on one page, standalone (the site's nav and
 * footer are hidden here, lib/siteChrome.ts). Its tokens apply only inside DesignSystemRoot.
 * Demos that show content use the newest matching published document in Sanity, of any audience,
 * listed or not; with none, a one-line note shows in place of the demo.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getSiteSettings()
  return designSystemMetadata(site)
}

interface Section {
  id: string
  title: string
  content: ReactNode
}

export default async function DesignSystemPage() {
  const { data } = await sanityFetch({ query: DESIGN_SYSTEM_QUERY, perspective: 'published', stega: false })
  const demo = toDemoData(data)

  const groups: { title: string; sections: Section[] }[] = [
    {
      title: 'Foundations',
      sections: [
        { id: 'colors', title: 'Colors', content: <Colors /> },
        { id: 'type', title: 'Type', content: <Type /> },
        { id: 'spacing', title: 'Spacing, radius, motion', content: <Spacing /> },
        { id: 'tokens', title: 'Token map', content: <TokenMap /> },
      ],
    },
    {
      title: 'Brand',
      sections: [{ id: 'terminal', title: 'Terminal feel', content: <TerminalFeel portrait={demo.testimonial} /> }],
    },
    {
      title: 'Components',
      sections: [
        { id: 'navigation', title: 'Navigation', content: <NavigationDemo outline={demo.outline} /> },
        { id: 'actions', title: 'Actions', content: <ActionsDemo /> },
        { id: 'feedback', title: 'Feedback', content: <FeedbackDemo /> },
        { id: 'filters', title: 'Filters', content: <FiltersDemo mediums={demo.mediums} technologies={demo.technologies} /> },
        {
          id: 'cards',
          title: 'Cards',
          content: (
            <CardsDemo
              post={demo.post}
              clientProject={demo.clientProject}
              personalProject={demo.personalProject}
              tiles={demo.tiles}
              service={demo.service}
            />
          ),
        },
        { id: 'content', title: 'Content', content: <ContentDemo post={demo.post} outline={demo.outline} code={demo.code} author={demo.author} /> },
        {
          id: 'media',
          title: 'Media',
          content: <MediaDemo author={demo.author} testimonial={demo.testimonial} wrap={demo.wrap} video={demo.video} model={demo.model} />,
        },
        { id: 'testimonial', title: 'Testimonial', content: <TestimonialDemo testimonial={demo.testimonial} /> },
        { id: 'ascii', title: 'ASCII art', content: <AsciiDemo testimonial={demo.testimonial} /> },
      ],
    },
  ]

  return (
    <DesignSystemRoot>
      <div className={styles.page}>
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
                <a key={section.id} className={styles.link} href={`#${section.id}`}>
                  {section.title}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <main className={styles.main}>
          <header style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h1 style={{ margin: 0, fontSize: 'var(--text-32)' }}>cjoshmartin.com design system</h1>
            <p style={{ margin: 0, color: 'var(--gray-5)', maxWidth: 640 }}>
              Black page, white text, one mint accent, IBM Plex Mono everywhere. The tokens live in components/design-system/tokens.css and
              apply only on this page; the token map below shows what each one replaces in app/globals.css. The components are in
              components/design-system/, and the docs in docs/design-system/.
            </p>
          </header>
          {groups.flatMap((group) =>
            group.sections.map((section) => (
              <section key={section.id} id={section.id} className={styles.section}>
                <h2 style={{ margin: 0, alignSelf: 'flex-start', background: 'var(--mint)', color: '#000', padding: '4px 8px', fontSize: 'var(--text-20)' }}>
                  {section.title}
                </h2>
                {section.content}
              </section>
            )),
          )}
        </main>
      </div>
    </DesignSystemRoot>
  )
}
