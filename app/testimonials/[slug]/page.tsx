import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { toPlainText } from '@portabletext/react'

import styles from './testimonialPage.module.css'
import Testimonial from '@/app/components/Testimonial'
import { toTestimonialSummary } from '@/app/components/Testimonial/testimonialView'
import { FocusModes } from '@/app/components/Context/FocusMode'
import JsonLd from '@/app/components/JsonLd'
import { PageTitle } from '@/components/design-system/content/PageTitle'
import { BracketLink } from '@/components/design-system/navigation/BracketLink'
import { cutDescription, pageMetadata, pageTitle, testimonialPath } from '@/lib/seo'
import { personName, reviewJsonLd } from '@/lib/structuredData'
import { sanityFetch } from '@/sanity/lib/live'
import { TESTIMONIAL_PAGE_QUERY } from '@/sanity/lib/queries'
import { getSiteSettings } from '@/sanity/lib/siteSettings'

/*
 * A testimonial's own page (REP-239): the card the home page shows, the person who wrote it with
 * their profile link, and the developer projects that use it. Nothing on the site links here: people
 * find it through the sitemap and the links its author shares. proxy.ts answers unknown slugs with a
 * 404 before this renders.
 */

type Props = {
  params: Promise<{ slug: string }>
}

/**
 * The page's testimonial, with its developer projects. `clean` leaves out Visual Editing markers
 * (for metadata and structured data); otherwise they are added in Draft Mode only, as on every page.
 */
function fetchTestimonial(slug: string, clean = false) {
  return sanityFetch({
    query: TESTIMONIAL_PAGE_QUERY,
    params: { slug, audience: FocusModes.Developer },
    ...(clean ? { stega: false } : {}),
  })
}

/** "Testimonial from Andy Fate": the page's own title. */
function titleOf(testimonial: { firstName?: string | null; lastName?: string | null }): string {
  const name = personName(testimonial)
  return name ? `Testimonial from ${name}` : 'Testimonial'
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const [{ data: testimonial }, { site }] = await Promise.all([fetchTestimonial(slug, true), getSiteSettings()])

  if (!testimonial) {
    notFound()
  }

  const title = titleOf(testimonial)
  const quote = testimonial.body ? toPlainText(testimonial.body) : ''
  return pageMetadata(site, {
    path: testimonialPath(slug),
    title: pageTitle(site, title),
    shareTitle: title,
    // The quote; without one, the site's default description.
    description: quote ? cutDescription(quote) : undefined,
    // The site's default image, never the person's photo: link previews don't spread their photo.
  })
}

export default async function Page(props: Props) {
  const { slug } = await props.params
  const [{ data: testimonial }, { data: clean }, { site, owner }] = await Promise.all([
    fetchTestimonial(slug),
    fetchTestimonial(slug, true),
    getSiteSettings(),
  ])

  if (!testimonial) {
    notFound()
  }

  const card = toTestimonialSummary(testimonial)
  const { firstName, lastName, jobTitle, relationship } = testimonial
  const projects = testimonial.projects ?? []

  return (
    <div className={styles.container}>
      {clean && (
        <JsonLd
          data={reviewJsonLd(site, {
            path: testimonialPath(slug),
            author: clean,
            body: clean.body ? toPlainText(clean.body) : undefined,
            reviewed: owner,
          })}
        />
      )}
      <PageTitle>{titleOf(testimonial)}</PageTitle>
      <Testimonial testimonials={[card]} wide />
      <section className={styles.person} aria-label="Who wrote it">
        <h2>
          {firstName} {lastName}
        </h2>
        {jobTitle && <p>{jobTitle}</p>}
        {relationship && <p>{relationship}</p>}
        {card.link && <BracketLink variant="inline" title="Profile" href={card.link} external />}
      </section>
      {projects.length > 0 && (
        <section className={styles.projects}>
          <h2>Projects</h2>
          <ul>
            {projects.map((project) => (
              <li key={project._id}>
                <BracketLink variant="inline" title={project.title ?? 'Untitled'} href={`/projects/${project.slug}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
