import { toTestimonialViews } from '@/app/components/Testimonial/testimonialView'
import { sanityFetch } from '@/sanity/lib/live'
import { TESTIMONIALS_QUERY } from '@/sanity/lib/queries'

/**
 * GET /api/testimonials: every published testimonial, newest first, as JSON, in the shape the home
 * page's testimonial component gets (`TestimonialView`: names, job title, relationship, profile
 * link, the body as plain text, the parsed ASCII art and the photo's URL and alt text).
 *
 * Public and read-only, so any origin may call it. It never returns drafts, even in Draft Mode.
 * The Sanity data comes from the Next.js Data Cache, which the revalidation webhook and
 * <SanityLive> expire as they do for every page.
 */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

export async function GET() {
  const { data } = await sanityFetch({ query: TESTIMONIALS_QUERY, perspective: 'published', stega: false })
  return Response.json({ testimonials: toTestimonialViews(data) }, { headers: CORS_HEADERS })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}
