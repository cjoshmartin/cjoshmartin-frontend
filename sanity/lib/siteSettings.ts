import type { Metadata } from 'next'
import { cache } from 'react'

import {
  APPLE_ICON_SIZE,
  FAVICON_SIZES,
  pageMetadata,
  pageTitle,
  STATIC_PAGES,
  text,
  type SiteSeo,
  type StaticPage,
} from '@/lib/seo'
import { hasAsset, ogImage, squareIconUrl, type SanityImageWithAsset } from '@/sanity/lib/image'
import { sanityFetch } from '@/sanity/lib/live'
import { SITE_SETTINGS_QUERY } from '@/sanity/lib/queries'

/*
 * The Site settings document (`siteSettings`, edited in the Studio under "Site settings") is the
 * source of the site's name, description, default link-preview image, favicon and section names,
 * and of the titles and descriptions of the pages that are not Sanity documents. It is read once
 * per request, without Visual Editing markers, since its text only goes into metadata.
 */
export const getSiteSettings = cache(async () => {
  const { data } = await sanityFetch({ query: SITE_SETTINGS_QUERY, stega: false })
  if (!data) {
    throw new Error('The "siteSettings" document was not found in Sanity: create it in the Studio under Site settings.')
  }

  const site: SiteSeo = {
    name: text(data.siteName) ?? '',
    description: text(data.siteDescription) ?? '',
    defaultImage: hasAsset(data.defaultImage) ? ogImage(data.defaultImage) : undefined,
    sections: {
      blogPost: text(data.blogSection) ?? '',
      project: text(data.projectsSection) ?? '',
    },
  }
  const pages: Record<StaticPage, typeof data.blogPage> = {
    blogPage: data.blogPage,
    projectsPage: data.projectsPage,
    clientProjectsPage: data.clientProjectsPage,
    personalProjectsPage: data.personalProjectsPage,
    startAProjectPage: data.startAProjectPage,
    screenPage: data.screenPage,
    settingsPage: data.settingsPage,
    asciiPage: data.asciiPage,
  }
  const favicon = hasAsset(data.favicon) ? data.favicon : undefined
  return {
    site,
    pages,
    owner: data.owner,
    icons: favicon ? faviconIcons(favicon) : undefined,
    /** Target of /favicon.ico (app/favicon.ico/route.ts). */
    faviconUrl: favicon ? squareIconUrl(favicon, FAVICON_SIZES[0]) : undefined,
  }
})

/**
 * The icon links of every page, built from the favicon on the Sanity CDN: square PNGs, with the
 * picture padded to a square rather than cut off (Google only shows a square favicon). The Apple
 * touch icon is padded with white, because iOS shows transparent pixels as black.
 */
function faviconIcons(favicon: SanityImageWithAsset): NonNullable<Metadata['icons']> {
  const png = (size: number, background?: string) => ({
    url: squareIconUrl(favicon, size, background),
    sizes: `${size}x${size}`,
    type: 'image/png',
  })
  return {
    icon: FAVICON_SIZES.map((size) => png(size)),
    apple: [png(APPLE_ICON_SIZE, 'ffffff')],
  }
}

/** Metadata of a page that is not a Sanity document, from its SEO fields in Site settings. */
export async function staticPageMetadata(page: StaticPage): Promise<Metadata> {
  const { site, pages } = await getSiteSettings()
  const seo = pages[page]
  const title = text(seo?.title) ?? ''
  return pageMetadata(site, {
    path: STATIC_PAGES[page].path,
    title: pageTitle(site, title),
    shareTitle: title,
    description: seo?.description,
    image: hasAsset(seo?.image) ? ogImage(seo.image) : undefined,
    noIndex: STATIC_PAGES[page].noIndex,
  })
}
