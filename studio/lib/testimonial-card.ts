import {toPlainText} from '@portabletext/toolkit'

import {type AsciiArt, parseAsciiArt} from '../../app/components/Testimonial/asciiArt'
import type {TestimonialCardData} from '../../app/components/Testimonial/TestimonialCard'

/** The testimonial fields the card reads, as the form holds them (unpublished edits included). */
export interface TestimonialFormValue {
  firstName?: string
  lastName?: string
  jobTitle?: string
  relationship?: string
  link?: string
  body?: Parameters<typeof toPlainText>[0]
  asciiArt?: string
  image?: {alt?: string}
}

/**
 * The stored art, parsed the way the site parses it: only the generator's markup is shown, so
 * nothing else in the field is ever rendered, let alone injected as HTML.
 */
function cardArt(stored: string | undefined): AsciiArt | null {
  if (!stored) return null
  const parsed = parseAsciiArt(stored)
  return parsed.ok ? parsed.art : null
}

/**
 * What the home page card shows for the testimonial in the form, mapped the way the site's
 * `toTestimonialView` maps a published one (app/components/Testimonial/testimonialView.ts): empty
 * strings for missing text, and the quote as the plain text of the rich-text body.
 */
export function testimonialCardData(value: TestimonialFormValue | undefined): TestimonialCardData {
  return {
    firstName: value?.firstName ?? '',
    lastName: value?.lastName ?? '',
    jobTitle: value?.jobTitle ?? '',
    relationship: value?.relationship ?? '',
    link: value?.link ?? undefined,
    body: value?.body ? toPlainText(value.body) : '',
    asciiArt: cardArt(value?.asciiArt),
    imageAlt: value?.image?.alt ?? '',
  }
}
