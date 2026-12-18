/*
 * The rules for page titles and URLs. The text they use (the site's name and description, the
 * section names, the default link-preview image, the list pages' titles and descriptions) is
 * edited in Sanity, in the Site settings document (`siteSettings`): lib/siteSettings.ts reads it,
 * and lib/seo.ts builds every page's metadata from both.
 *
 * This file imports nothing, so the Studio's tests can import it: the Studio keeps its own copy of
 * these rules (studio/lib/seo-defaults.ts), for the grey defaults in empty SEO fields and the SEO
 * preview, and studio/test/seo-defaults.test.ts checks that the copy gives the same results.
 */

/** The site's address: the canonical URLs, og:url and the structured data's ids are built on it. */
export const SITE_URL = 'https://cjoshmartin.com'

export const LOCALE = 'en_US'

/** Semrush Site Audit warns about titles longer than 70 characters, or of 10 characters or fewer. */
export const TITLE_MAX_LENGTH = 70
export const TITLE_MIN_LENGTH = 10
/** Search engines usually cut meta descriptions after about 160 characters. */
export const DESCRIPTION_MAX_LENGTH = 160

/**
 * Sizes of the square PNG icons built from the Site settings favicon. Google only shows a square
 * favicon (1:1) and recommends one larger than 48x48; browsers pick the size they need.
 */
export const FAVICON_SIZES = [48, 96, 192] as const
/** Size of the Apple touch icon (home screens), also built from the favicon. */
export const APPLE_ICON_SIZE = 180

export interface PageImage {
  url: string
  width?: number
  height?: number
  alt?: string
}

/** The site-wide values from the Site settings document that titles, metadata and structured data use. */
export interface SiteSeo {
  /** After every page title, and og:site_name. */
  name: string
  /** Meta description of the home page and of every page without its own. */
  description: string
  /** Link-preview image of pages without one of their own. */
  defaultImage?: PageImage
  /** Section names of blog posts and projects: in their page titles and their article:section. */
  sections: { blogPost: string; project: string }
}

/** Document types with their own page, and so their own SEO fields. */
export type SeoDocumentType = 'homePage' | 'blogPost' | 'project' | 'flexPage'

/** Site path of a document's page. */
export function documentPath(type: SeoDocumentType, slug?: string | null): string {
  switch (type) {
    case 'homePage':
      return '/'
    case 'blogPost':
      return `/blog/${slug ?? ''}`
    case 'project':
      return `/projects/${slug ?? ''}`
    case 'flexPage':
      return `/flex/${slug ?? ''}`
  }
}

/** Site path of a testimonial's page (REP-239). Testimonials have no SEO fields of their own. */
export function testimonialPath(slug: string): string {
  return `/testimonials/${slug}`
}

/**
 * Text cut to a meta description's length: whole words, ending in "…" when it was cut. Whitespace
 * runs become single spaces.
 */
export function cutDescription(value: string, maxLength: number = DESCRIPTION_MAX_LENGTH): string {
  const flat = value.replace(/\s+/g, ' ').trim()
  if (flat.length <= maxLength) return flat
  const cut = flat.slice(0, maxLength - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}

/** Absolute URL of a site path. The home page is the bare origin, as it always has been. */
export function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`
}

/**
 * Full <title> of a page: its own title, its section (if any), then the site name. A title that is
 * the site name itself (the home page without an SEO title) is not followed by it again.
 */
export function pageTitle(site: SiteSeo, title: string, section?: string): string {
  const parts = [title, section]
  if (title !== site.name) parts.push(site.name)
  return parts.filter(Boolean).join(' - ')
}

/**
 * The home page's title in its <title>, link previews and structured data: its SEO title, else
 * the site name. The document's own title ("Home") only names it in the Studio: on X, LinkedIn and
 * Pinterest the title is the only text a link preview shows.
 */
export function homePageTitle(site: SiteSeo, seoTitle: string | null | undefined): string {
  return seoTitle?.trim() || site.name
}

/** Section of a document's page: named in its <title> and its article:section. */
export function documentSection(site: SiteSeo, type: SeoDocumentType): string | undefined {
  switch (type) {
    case 'blogPost':
      return site.sections.blogPost
    case 'project':
      return site.sections.project
    default:
      return undefined
  }
}

/** Full <title> of a document's page, from its SEO title (or its own title). */
export function documentTitle(site: SiteSeo, type: SeoDocumentType, title: string): string {
  return pageTitle(site, title, documentSection(site, type))
}

/**
 * Pages that are not Sanity documents. Their titles and descriptions are edited in the Site
 * settings document, in the field named here.
 */
export const STATIC_PAGES = {
  blogPage: { path: '/blog', noIndex: false },
  projectsPage: { path: '/projects', noIndex: false },
  // The filtered project lists are views of /projects, which is their canonical URL.
  clientProjectsPage: { path: '/projects', noIndex: false },
  personalProjectsPage: { path: '/projects', noIndex: false },
  startAProjectPage: { path: '/start-a-project', noIndex: false },
  // Utility pages, kept out of search results.
  screenPage: { path: '/screen', noIndex: true },
  settingsPage: { path: '/settings', noIndex: true },
  asciiPage: { path: '/ascii', noIndex: true },
} as const

export type StaticPage = keyof typeof STATIC_PAGES
