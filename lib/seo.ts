import type { Metadata } from 'next'

import { absoluteUrl, LOCALE, SITE_URL, type PageImage, type SiteSeo } from './seo-rules.ts'

export * from './seo-rules.ts'

/*
 * Search and link-preview metadata of every page: the full <title>, the meta description, the
 * canonical URL, Open Graph (https://ogp.me) and X card tags. Each page passes what it knows to
 * `pageMetadata`, which applies the same rules everywhere:
 *
 * - every page has its own canonical URL, which is also og:url (absolute, https);
 * - og:title, og:type, og:image and og:url are always set (the four the protocol requires), with
 *   og:description, og:site_name and og:locale;
 * - og:image always has its width, height and alt text, falling back to the site's default image
 *   (Site settings in Sanity);
 * - articles (blog posts and projects) add article:published_time, modified_time, author, section
 *   and tags;
 * - pages kept out of search results (unlisted posts, utility pages) get robots noindex, follow.
 */

export interface PageSeo {
  /** Site path, starting with `/`. */
  path: string
  /** Full <title>. */
  title: string
  /** og:title and twitter:title: the page's own title, without the site name (og:site_name has it). */
  shareTitle: string
  description?: string | null
  image?: PageImage
  /** `article` for blog posts and projects, `website` for everything else. */
  type?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
  section?: string
  tags?: string[]
  /** Keeps the page out of search results. Its links are still followed. */
  noIndex?: boolean
}

/** Trimmed text, or undefined when there is none. */
export function text(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

/** Metadata of a page, following the rules at the top of this file. */
export function pageMetadata(site: SiteSeo, page: PageSeo): Metadata {
  const url = absoluteUrl(page.path)
  const description = text(page.description) ?? site.description
  const image = page.image ?? site.defaultImage
  const imageAlt = (image && text(image.alt)) ?? page.shareTitle
  const shared = {
    url,
    title: page.shareTitle,
    description,
    siteName: site.name,
    locale: LOCALE,
    images: image ? [{ url: image.url, width: image.width, height: image.height, alt: imageAlt }] : [],
  }

  return {
    title: page.title,
    description,
    alternates: { canonical: url },
    ...(page.noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph:
      page.type === 'article'
        ? {
            ...shared,
            type: 'article',
            publishedTime: page.publishedTime ?? undefined,
            modifiedTime: page.modifiedTime ?? undefined,
            authors: [SITE_URL],
            section: page.section,
            tags: page.tags?.length ? page.tags : undefined,
          }
        : { ...shared, type: 'website' },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: page.shareTitle,
      description,
      images: image ? [{ url: image.url, alt: imageAlt }] : [],
    },
  }
}
