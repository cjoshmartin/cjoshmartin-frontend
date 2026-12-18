/**
 * A testimonial's slug and page address (REP-239). The Studio's "Generate" button and the
 * testimonial-slugs migration both make the slug here, so they always agree: "Andy" "Fate" gives
 * "andy-fate", the page is /testimonials/andy-fate.
 *
 * This file imports nothing, so the migration and the tests can import it.
 */

/** The site path of a testimonial's page. */
export function testimonialPath(slug: string): string {
  return `/testimonials/${slug}`
}

/** The fields a testimonial's slug is made from. */
export interface NameFields {
  firstName?: unknown
  lastName?: unknown
}

/** The text the slug is made from: first and last name. */
export function testimonialSlugSource(document: object): string {
  const {firstName, lastName} = document as NameFields
  return [firstName, lastName].filter((part): part is string => typeof part === 'string').join(' ')
}

/**
 * Lowercase letters and digits separated by single hyphens (the format `validateSlugFormat`
 * accepts). Accents are dropped ("Zoë" gives "zoe"); everything else that is not a letter or a
 * digit separates words. Empty when there is nothing to make a slug from.
 */
export function slugifyName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** The slug of a testimonial: its first and last name, slugified. */
export function testimonialSlug(document: NameFields): string {
  return slugifyName(testimonialSlugSource(document))
}
