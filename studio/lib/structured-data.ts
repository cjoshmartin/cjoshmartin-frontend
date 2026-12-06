/**
 * The JSON-LD structured data the site outputs (https://schema.org), so the SEO preview can show
 * it. It follows lib/structuredData.ts in the Next.js app, which the Studio does not import, and
 * test/structured-data.test.ts checks that both give the same JSON.
 *
 * - the home page: the WebSite, a ProfilePage and the Person it is about (the home page's author);
 * - blog posts (BlogPosting) and projects (Article): headline, description, images, publish and
 *   modify dates, author, section and keywords, as part of the WebSite.
 */

import {absoluteUrl, LOCALE, SITE_URL, type SiteSeo} from './seo-defaults'

export type JsonLd = Record<string, unknown>

const SCHEMA_CONTEXT = 'https://schema.org'
const LANGUAGE = LOCALE.replace('_', '-')
export const WEBSITE_ID = `${SITE_URL}/#website`
export const PERSON_ID = `${SITE_URL}/#person`

/** The site-wide values the structured data uses. */
type SiteText = Pick<SiteSeo, 'name' | 'description'>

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
    Object.entries(node).filter(
      ([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0),
    ),
  )
}

/** The person's full name, or undefined when the person document has none. */
export function personName(person: PersonInfo | null | undefined): string | undefined {
  return clean([person?.firstName, person?.lastName].map(clean).filter(Boolean).join(' '))
}

function personNode(person: PersonInfo | null | undefined): JsonLd {
  const location = clean(person?.location)
  const github = clean(person?.github)
  return compact({
    '@type': 'Person',
    '@id': PERSON_ID,
    name: personName(person),
    url: SITE_URL,
    jobTitle: clean(person?.jobTitle),
    image: person?.imageUrl,
    homeLocation: location ? {'@type': 'Place', name: location} : undefined,
    sameAs: github ? [github] : undefined,
  })
}

function websiteNode(site: SiteText): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: site.name,
    description: site.description,
    inLanguage: LANGUAGE,
    publisher: {'@id': PERSON_ID},
  }
}

/** The home page: the site, the profile page and its person. */
export function homePageJsonLd(
  site: SiteText,
  page: {title: string; description?: string | null; person?: PersonInfo | null},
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
        isPartOf: {'@id': WEBSITE_ID},
        mainEntity: {'@id': PERSON_ID},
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
  /** Absolute image URLs, widest aspect ratio first. Empty when the page has no image of its own. */
  images?: string[]
  datePublished?: string | null
  dateModified?: string | null
  section?: string
  keywords?: string[]
  /** The post's author (else the home page's author). */
  author?: PersonInfo | null
}

/** A blog post or project. */
export function articleJsonLd(site: SiteText, article: ArticleInfo): JsonLd {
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
    author: authorName
      ? {'@type': 'Person', '@id': PERSON_ID, name: authorName, url: SITE_URL}
      : undefined,
    articleSection: article.section,
    keywords: article.keywords?.length ? article.keywords.join(', ') : undefined,
    inLanguage: LANGUAGE,
    isPartOf: {'@type': 'WebSite', '@id': WEBSITE_ID, name: site.name, url: SITE_URL},
  })
}

/** Crops of a page's image for structured data: 16:9, 4:3 and 1:1, 1200 wide, as the site builds them. */
export const STRUCTURED_DATA_IMAGE_SIZES = [
  {width: 1200, height: 675},
  {width: 1200, height: 900},
  {width: 1200, height: 1200},
] as const

/** Size of the person's photo in structured data, as the site builds it. */
export const PERSON_IMAGE_SIZE = {width: 800, height: 800} as const
