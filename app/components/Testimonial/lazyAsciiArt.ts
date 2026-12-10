/*
 * The home page rotates through every testimonial, but its HTML carries only the portrait it shows
 * first: each portrait is tens of kilobytes, and sending all of them made up most of the page. The
 * rest of the rotation comes without art, and the browser loads each portrait from
 * GET /api/testimonials/<id>/ascii-art (app/api/testimonials/[id]/ascii-art/route.ts) one turn
 * ahead, so it is ready when its card shows.
 *
 * Since REP-242 the site's testimonial card (the design-system Testimonial) draws the dithered photo
 * instead of the ASCII portrait, so no page sends art any more (every page passes `withoutAsciiArt`
 * summaries) and nothing on the site calls the loader below or that route.
 *
 * Kept free of app imports so unit tests can load it.
 */
import type { AsciiArt } from './asciiArt'
import type { TestimonialView } from './testimonialView'

/** A testimonial without its portrait: the home page's rotation list. */
export type TestimonialSummary = Omit<TestimonialView, 'asciiArt'>

/** What GET /api/testimonials/<id>/ascii-art returns: the parsed art, or null when there is none. */
export interface AsciiArtResponse {
  asciiArt: AsciiArt | null
}

/** How long the browser waits for a portrait before showing the card without it. */
export const ASCII_ART_TIMEOUT_MS = 15_000

// Sanity document ids: letters, digits, `_`, `-` and `.`, at most 128 characters, not starting with `-`.
const TESTIMONIAL_ID = /^[A-Za-z0-9_.][A-Za-z0-9_.-]{0,127}$/

export function isTestimonialId(id: string): boolean {
  return TESTIMONIAL_ID.test(id)
}

export function asciiArtPath(id: string): string {
  return `/api/testimonials/${encodeURIComponent(id)}/ascii-art`
}

export function withoutAsciiArt(testimonial: TestimonialView): TestimonialSummary {
  const { asciiArt, ...summary } = testimonial
  return summary
}

/**
 * Returns a function that loads a testimonial's portrait by its id. Each portrait is requested
 * once; `known` holds the ones the page already has. A failed or timed-out request resolves to
 * null (the card shows without art) and is not remembered, so the next turn tries again.
 */
export function createAsciiArtLoader(
  known: Readonly<Record<string, AsciiArt | null>> = {},
  fetchArt: typeof fetch = fetch,
): (id: string) => Promise<AsciiArt | null> {
  const loaded = new Map<string, Promise<AsciiArt | null>>(
    Object.keys(known).map((id) => [id, Promise.resolve(known[id] ?? null)]),
  )
  return (id) => {
    const cached = loaded.get(id)
    if (cached) {
      return cached
    }
    const loading = fetchArt(asciiArtPath(id), { signal: AbortSignal.timeout(ASCII_ART_TIMEOUT_MS) })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return ((await response.json()) as AsciiArtResponse).asciiArt
      })
      .catch((error: unknown) => {
        loaded.delete(id)
        console.warn(`Testimonial ${id}: the portrait did not load, so the card shows without it`, error)
        return null
      })
    loaded.set(id, loading)
    return loading
  }
}
