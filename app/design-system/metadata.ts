import type { Metadata } from 'next'

import { pageMetadata, pageTitle, type SiteSeo } from '../../lib/seo.ts'

/*
 * /design-system's metadata. Its title and description are written here, not in Sanity (REP-273).
 * The page is hidden: kept out of search results (noindex), out of the sitemap, disallowed in
 * public/robots.txt and not linked from the site's nav.
 */
export const DESIGN_SYSTEM_PAGE = {
  path: '/design-system',
  title: 'Design system',
  description: "The design system of cjoshmartin.com: colors, type, spacing, motion, the token map, and a live demo of every component.",
  noIndex: true,
} as const

export function designSystemMetadata(site: SiteSeo): Metadata {
  return pageMetadata(site, {
    path: DESIGN_SYSTEM_PAGE.path,
    title: pageTitle(site, DESIGN_SYSTEM_PAGE.title),
    shareTitle: DESIGN_SYSTEM_PAGE.title,
    description: DESIGN_SYSTEM_PAGE.description,
    noIndex: DESIGN_SYSTEM_PAGE.noIndex,
  })
}
