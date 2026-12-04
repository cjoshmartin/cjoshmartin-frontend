import type { Metadata } from 'next'
import { cache } from 'react'

import { pageMetadata, pageTitle, STATIC_PAGES, text, type SiteSeo, type StaticPage } from '@/lib/seo'
import { hasAsset, ogImage } from '@/sanity/lib/image'
import { sanityFetch } from '@/sanity/lib/live'
import { SITE_SETTINGS_QUERY } from '@/sanity/lib/queries'

/*
 * The Site settings document (`siteSettings`, edited in the Studio under "Site settings") is the
 * source of the site's name, description, default link-preview image and section names, and of
 * the titles and descriptions of the pages that are not Sanity documents. It is read once per
 * request, without Visual Editing markers, since its text only goes into metadata.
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
  return { site, pages, owner: data.owner }
})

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
