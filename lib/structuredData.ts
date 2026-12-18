import { absoluteUrl, LOCALE, SITE_URL, type SiteSeo } from './seo-rules.ts'

/*
 * JSON-LD structured data (https://schema.org), rendered by app/components/JsonLd.tsx:
 *
 * - the home page: the WebSite, a ProfilePage and the Person it is about (the home page's author);
 * - blog posts (BlogPosting) and projects (Article): headline, description, images, publish and
 *   modify dates, author, section and keywords, as part of the WebSite;
 * - testimonial pages (REP-239): a Review of Josh by the person who wrote it, without a rating.
 *
 * The Person and the WebSite have fixed @ids, so search engines can tell that every page refers to
 * the same person and site. Every value comes from Sanity (the page, its author, the Site settings),
 * read with stega off, so it holds no Visual Editing markers.
 *
 * This file imports only lib/seo-rules.ts, so the Studio's tests can import it: the Studio's SEO
 * preview shows the same JSON-LD from its own copy (studio/lib/structured-data.ts), and
 * studio/test/structured-data.test.ts checks that the copy gives the same results.
 */

export type JsonLd = Record<string, unknown>

const SCHEMA_CONTEXT = 'https://schema.org'
const LANGUAGE = LOCALE.replace('_', '-')
export const WEBSITE_ID = `${SITE_URL}/#website`
export const PERSON_ID = `${SITE_URL}/#person`

/** The author fields the structured data uses. The email address is left out on purpose. */
export interface PersonInfo {
  firstName?: string | null
  lastName?: string | null
  jobTitle?: string | null
  location?: string | null
  github?: string | null
  /** Absolute URL of the person's photo. */
  imageUrl?: string
}

function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

/** Drops keys whose value is undefined or an empty array, so the JSON holds only what is known. */
function compact(node: JsonLd): JsonLd {
  return Object.fromEntries(
    Object.entries(node).filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0)),
  )
}

/** The person's full name, or undefined when the person document has none. */
export function personName(person: PersonInfo | null | undefined): string | undefined {
  return clean([person?.firstName, person?.lastName].map(clean).filter(Boolean).join(' '))
}

export function personNode(person: PersonInfo | null | undefined): JsonLd {
  const location = clean(person?.location)
  const github = clean(person?.github)
  return compact({
    '@type': 'Person',
    '@id': PERSON_ID,
    name: personName(person),
    url: SITE_URL,
    jobTitle: clean(person?.jobTitle),
    image: person?.imageUrl,
    homeLocation: location ? { '@type': 'Place', name: location } : undefined,
    sameAs: github ? [github] : undefined,
  })
}

export function websiteNode(site: SiteSeo): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: site.name,
    description: site.description,
    inLanguage: LANGUAGE,
    publisher: { '@id': PERSON_ID },
  }
}

/** The home page: the site, the profile page and its person. */
export function homePageJsonLd(
  site: SiteSeo,
  page: { title: string; description?: string | null; person?: PersonInfo | null },
): JsonLd {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      websiteNode(site),
      compact({
        '@type': 'ProfilePage',
        '@id': `${SITE_URL}/#profile`,
        url: SITE_URL,
        name: page.title,
        description: clean(page.description) ?? site.description,
        inLanguage: LANGUAGE,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': PERSON_ID },
      }),
      personNode(page.person),
    ],
  }
}

export interface ArticleInfo {
  /** `BlogPosting` for blog posts, `Article` for projects. */
  type: 'BlogPosting' | 'Article'
  /** Site path, starting with `/`. */
  path: string
  headline: string
  description?: string | null
  /** Absolute image URLs, widest aspect ratio first. Leave empty when the page has no image of its own. */
  images?: string[]
  datePublished?: string | null
  dateModified?: string | null
  section?: string
  keywords?: string[]
  /** The post's author (else the home page's author). */
  author?: PersonInfo | null
}

/** A blog post or project. */
export function articleJsonLd(site: SiteSeo, article: ArticleInfo): JsonLd {
  const url = absoluteUrl(article.path)
  const authorName = personName(article.author)
  return compact({
    '@context': SCHEMA_CONTEXT,
    '@type': article.type,
    '@id': `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: article.headline,
    description: clean(article.description),
    image: article.images,
    datePublished: clean(article.datePublished),
    dateModified: clean(article.dateModified),
    author: authorName ? { '@type': 'Person', '@id': PERSON_ID, name: authorName, url: SITE_URL } : undefined,
    articleSection: article.section,
    keywords: article.keywords?.length ? article.keywords.join(', ') : undefined,
    inLanguage: LANGUAGE,
    isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID, name: site.name, url: SITE_URL },
  })
}

export interface ReviewInfo {
  /** Site path, starting with `/`. */
  path: string
  /** The person who wrote the testimonial. */
  author: { firstName?: string | null; lastName?: string | null; jobTitle?: string | null; link?: string | null }
  /** The testimonial's text. */
  body?: string | null
  /** Who is reviewed: the home page's author. */
  reviewed?: PersonInfo | null
}

/**
 * A testimonial page: a Review of the site's person (the same @id as on the home page) by the
 * testimonial's author, with their profile link as their url. Testimonials have no rating.
 */
export function reviewJsonLd(site: SiteSeo, review: ReviewInfo): JsonLd {
  const url = absoluteUrl(review.path)
  const authorName = personName(review.author)
  return compact({
    '@context': SCHEMA_CONTEXT,
    '@type': 'Review',
    '@id': `${url}#review`,
    url,
    mainEntityOfPage: url,
    author: authorName
      ? compact({
          '@type': 'Person',
          name: authorName,
          jobTitle: clean(review.author.jobTitle),
          url: clean(review.author.link),
        })
      : undefined,
    itemReviewed: personNode(review.reviewed),
    reviewBody: clean(review.body),
    inLanguage: LANGUAGE,
    isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID, name: site.name, url: SITE_URL },
  })
}

/**
 * The JSON for a `<script type="application/ld+json">`. `<` is escaped so text from the CMS cannot
 * close the script element (the escaping the Next.js JSON-LD guide recommends).
 */
export function jsonLdScript(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
