import { isTestimonialId, type AsciiArtResponse } from '@/app/components/Testimonial/lazyAsciiArt'
import { testimonialAsciiArt } from '@/app/components/Testimonial/testimonialView'
import { sanityFetch } from '@/sanity/lib/live'
import { TESTIMONIAL_ASCII_ART_QUERY } from '@/sanity/lib/queries'

/**
 * GET /api/testimonials/<id>/ascii-art: one testimonial's parsed ASCII portrait, as
 * `{ asciiArt }` (null when it has none, or its art is not the generator's markup). The home page
 * sends only the portrait it shows first and loads the others from here as they rotate in
 * (app/components/Testimonial/lazyAsciiArt.ts). Since REP-242 the site's testimonial card shows
 * the dithered photo instead, so no page of the site calls this any more.
 *
 * Read-only, for this site's pages (no CORS headers). Like a page, it reads published content, and
 * drafts in Draft Mode. The Sanity data comes from the Next.js Data Cache, which the revalidation
 * webhook and <SanityLive> expire as they do for every page. 400 for a malformed id, 404 when no
 * testimonial has it.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isTestimonialId(id)) {
    return Response.json({ error: 'Not a testimonial id' }, { status: 400 })
  }

  const { data } = await sanityFetch({ query: TESTIMONIAL_ASCII_ART_QUERY, params: { id }, stega: false })
  if (!data) {
    return Response.json({ error: 'No testimonial has this id' }, { status: 404 })
  }

  const body: AsciiArtResponse = { asciiArt: testimonialAsciiArt(data) }
  return Response.json(body)
}
