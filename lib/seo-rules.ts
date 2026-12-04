/*
 * The site's name, default description and default image, and the rules for page titles and URLs.
 * lib/seo.ts builds every page's metadata from them.
 *
 * This file imports nothing, so the Studio's tests can import it: the Studio keeps its own copy of
 * these values and rules (studio/lib/seo-defaults.ts), for the grey defaults in empty SEO fields and
 * the SEO preview, and studio/test/seo-defaults.test.ts checks that the copy matches this file.
 */

export const SITE_URL = 'https://cjoshmartin.com'
export const SITE_NAME = "Josh Martin's Website"

/**
 * Meta description of the home page, and of every page without its own (flex pages with an empty
 * SEO description, and pages that set none).
 */
export const SITE_DESCRIPTION =
  'This website showcase the work of Josh Martin. A Chicago based (freelance) programmer who can create your next mobile app, web application or embedded project'

export const LOCALE = 'en_US'

/** Semrush Site Audit warns about titles longer than 70 characters, or of 10 characters or fewer. */
export const TITLE_MAX_LENGTH = 70
export const TITLE_MIN_LENGTH = 10
/** Search engines usually cut meta descriptions after about 160 characters. */
export const DESCRIPTION_MAX_LENGTH = 160

export interface PageImage {
  url: string
  width?: number
  height?: number
  alt?: string
}

/**
 * Link-preview image of pages without one of their own: the stock photo the site has always used,
 * as a 1200x630 JPEG (the size Open Graph and X cards display, in a format every crawler reads).
 */
export const DEFAULT_IMAGE = {
  url: 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?fm=jpg&fit=crop&w=1200&h=630&q=80',
  width: 1200,
  height: 630,
  alt: 'Code on a laptop screen',
} satisfies PageImage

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

/** Absolute URL of a site path. The home page is the bare origin, as it always has been. */
export function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`
}

/** Full <title> of a page: its own title, its section (if any), then the site name. */
export function pageTitle(title: string, section?: string): string {
  return [title, section, SITE_NAME].filter(Boolean).join(' - ')
}

/** Section of a document's page: named in its <title> and its article:section. */
export const DOCUMENT_SECTIONS: Record<SeoDocumentType, string | undefined> = {
  homePage: undefined,
  blogPost: 'Blog',
  project: 'Projects',
  flexPage: undefined,
}

/** Full <title> of a document's page, from its SEO title (or its own title). */
export function documentTitle(type: SeoDocumentType, title: string): string {
  return pageTitle(title, DOCUMENT_SECTIONS[type])
}
