import { toPlainText } from '@portabletext/react'
import { stegaClean } from '@sanity/client/stega'

import { hasAsset, originalImageUrl } from '@/sanity/lib/image'
import type { TestimonialCardData, TestimonialData } from '@/sanity/lib/types'

import { parseAsciiArt, type AsciiArt } from './asciiArt.ts'
import type { TestimonialSummary } from './lazyAsciiArt.ts'

/** A testimonial prepared on the server, with its ASCII art: what /api/testimonials serves. */
export interface TestimonialView {
  key: string
  firstName: string
  lastName: string
  jobTitle: string
  relationship: string
  /** Attribute value, so stega characters are removed. */
  link?: string
  /** Plain text of the rich-text body (the old site stripped the HTML the same way). */
  body: string
  /**
   * The generated art (testimonial-ascii-art Function / migration), parsed from its stored
   * `<span>` markup. Null when the field is empty or holds anything but that markup.
   */
  asciiArt: AsciiArt | null
  imageUrl?: string
  imageAlt: string
}

/**
 * Parses a testimonial's stored art. Art that is not the generator's markup is not rendered; the
 * reason is logged on the server so the bad value can be found and regenerated.
 */
export function testimonialAsciiArt(testimonial: Pick<NonNullable<TestimonialData>, '_id' | 'asciiArt'>): AsciiArt | null {
  // Stega (Visual Editing) can append invisible characters to string fields in Draft Mode.
  const stored = stegaClean(testimonial.asciiArt)
  if (!stored) {
    return null
  }
  const parsed = parseAsciiArt(stored)
  if (!parsed.ok) {
    console.error(`Testimonial ${testimonial._id}: asciiArt is not generated art markup, so it is not shown (${parsed.reason})`)
    return null
  }
  return parsed.art
}

/**
 * What the site's testimonial card shows: everything but the ASCII art, which the pages don't fetch
 * (testimonialCardProjection in sanity/lib/queries.ts), since the card draws the dithered photo.
 */
export function toTestimonialSummary(testimonial: NonNullable<TestimonialCardData>): TestimonialSummary {
  const image = testimonial.image
  return {
    key: testimonial._id,
    firstName: testimonial.firstName ?? '',
    lastName: testimonial.lastName ?? '',
    jobTitle: testimonial.jobTitle ?? '',
    relationship: testimonial.relationship ?? '',
    link: stegaClean(testimonial.link) ?? undefined,
    body: testimonial.body ? toPlainText(testimonial.body) : '',
    imageUrl: hasAsset(image) ? originalImageUrl(image) : undefined,
    imageAlt: stegaClean(image?.alt) ?? '',
  }
}

/** The summary plus the parsed ASCII art, for /api/testimonials. */
export function toTestimonialView(testimonial: NonNullable<TestimonialData>): TestimonialView {
  const { imageUrl, imageAlt, ...summary } = toTestimonialSummary(testimonial)
  return { ...summary, asciiArt: testimonialAsciiArt(testimonial), imageUrl, imageAlt }
}

/** Testimonials in their stored order, skipping references to missing or unpublished ones. */
export function toTestimonialViews(testimonials: ReadonlyArray<TestimonialData> | null | undefined): TestimonialView[] {
  return (testimonials ?? []).filter((testimonial) => testimonial !== null).map(toTestimonialView)
}

/** Summaries in their stored order, skipping references to missing or unpublished ones. */
export function toTestimonialSummaries(testimonials: ReadonlyArray<TestimonialCardData> | null | undefined): TestimonialSummary[] {
  return (testimonials ?? []).filter((testimonial) => testimonial !== null).map(toTestimonialSummary)
}
