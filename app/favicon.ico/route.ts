import { getSiteSettings } from '@/sanity/lib/siteSettings'

/**
 * GET /favicon.ico, which browsers and other tools request without reading a page's icon links.
 * The favicon is in Sanity (Site settings), so this redirects to its 48x48 PNG on the Sanity CDN,
 * the first of the icons every page links to (app/layout.tsx). The redirect is temporary, because
 * the favicon can be changed in the Studio at any time. 404 when Site settings has no favicon.
 */
export async function GET() {
  const { faviconUrl } = await getSiteSettings()
  if (!faviconUrl) {
    return new Response('Not found', { status: 404 })
  }
  return Response.redirect(faviconUrl, 307)
}
