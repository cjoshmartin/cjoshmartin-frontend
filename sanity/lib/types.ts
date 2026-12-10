import type { StegaBranded } from '@sanity/client/stega'

import type {
  BLOG_POST_QUERY_RESULT,
  PROJECTS_LIST_QUERY_RESULT,
  TESTIMONIAL_CARDS_QUERY_RESULT,
  TESTIMONIALS_QUERY_RESULT,
} from '@/sanity.types'

/*
 * Shapes shared by several components, derived from the TypeGen query results. `sanityFetch`
 * brands strings that may carry stega (Visual Editing) characters, so these are branded too:
 * clean a value with `stegaClean` before comparing it or putting it in an attribute.
 */

type BlogPost = StegaBranded<NonNullable<BLOG_POST_QUERY_RESULT>>

/**
 * A Portable Text field projected with `portableTextItemProjection` (sanity/lib/queries.ts): post,
 * project and flex page bodies, bios and service descriptions.
 */
export type PortableTextBodyValue = NonNullable<BlogPost['body']>

type Testimonial = TESTIMONIALS_QUERY_RESULT[number]

/**
 * A testimonial with its ASCII art (testimonialProjection, /api/testimonials): branded when fetched
 * with stega, plain when fetched without it (/api/testimonials). Null where a reference names a
 * missing or unpublished testimonial.
 */
export type TestimonialData = StegaBranded<Testimonial> | Testimonial | null

type TestimonialCard = TESTIMONIAL_CARDS_QUERY_RESULT[number]

/**
 * A testimonial as the site's pages fetch it (testimonialCardProjection): TestimonialData without
 * the ASCII art. Null where a reference names a missing or unpublished testimonial.
 */
export type TestimonialCardData = StegaBranded<TestimonialCard> | TestimonialCard | null

/** The hero media array of a blog post or project. */
export type HeroMediaValue = NonNullable<BlogPost['heroMedia']>

/** An `imageWithAlt` value (hero images, content image, preview image). */
export type ImageWithAltValue = NonNullable<BlogPost['contentImage']>

/** A project card as PROJECTS_LIST_QUERY returns it. */
export type ProjectListItem = StegaBranded<PROJECTS_LIST_QUERY_RESULT>[number]
