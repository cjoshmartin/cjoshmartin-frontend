/**
 * What the testimonial-slugs migration does (REP-239), as plain data so tests can check it without
 * a dataset.
 *
 * Every testimonial without a slug gets `<first>-<last>` (testimonialSlug), drafts and release
 * versions included. Testimonials that have a slug keep it. If two different testimonials would end
 * up with the same slug, nothing is written: the plan lists them, and the migration stops.
 */
import {testimonialSlug} from '../../lib/testimonial-slug.ts'

export interface SlugDocument {
  _id: string
  _type?: string
  firstName?: unknown
  lastName?: unknown
  slug?: {current?: unknown} | null
}

export interface SlugPatch {
  _id: string
  slug: string
}

export interface DuplicateSlug {
  slug: string
  /** The testimonials (published ids) that would share it. */
  ids: string[]
}

export interface SlugPlan {
  /** The slugs to set. Empty on a second run. */
  patches: SlugPatch[]
  /** Testimonials without a slug and without a name to make one from. They are left alone. */
  unnamed: string[]
  /** Slugs two or more testimonials would share. When not empty, nothing may be written. */
  duplicates: DuplicateSlug[]
}

export const MIGRATED_TYPES = ['testimonial'] as const

/** The id of the published document: a draft or release version belongs to the same testimonial. */
export function publishedId(id: string): string {
  if (id.startsWith('drafts.')) return id.slice('drafts.'.length)
  if (id.startsWith('versions.')) return id.split('.').slice(2).join('.')
  return id
}

function currentSlug(document: SlugDocument): string | undefined {
  const current = document.slug?.current
  return typeof current === 'string' && current.trim() !== '' ? current : undefined
}

/** The slugs every testimonial would have after the migration, and what to write. */
export function planTestimonialSlugs(documents: ReadonlyArray<SlugDocument>): SlugPlan {
  const patches: SlugPatch[] = []
  const unnamed: string[] = []
  const owners = new Map<string, Set<string>>()

  for (const document of documents) {
    const existing = currentSlug(document)
    const slug = existing ?? testimonialSlug(document)
    if (!slug) {
      unnamed.push(document._id)
      continue
    }
    if (!existing) patches.push({_id: document._id, slug})
    const ids = owners.get(slug) ?? new Set<string>()
    ids.add(publishedId(document._id))
    owners.set(slug, ids)
  }

  const duplicates = [...owners]
    .filter(([, ids]) => ids.size > 1)
    .map(([slug, ids]) => ({slug, ids: [...ids].sort()}))
    .sort((a, b) => a.slug.localeCompare(b.slug))
  return {patches, unnamed, duplicates}
}

/** The error the migration stops with when slugs would clash. */
export function duplicatesMessage(duplicates: ReadonlyArray<DuplicateSlug>): string {
  const lines = duplicates.map(({slug, ids}) => `- "${slug}": ${ids.join(', ')}`)
  return [
    'Nothing was written: these testimonials would share a slug. Give one of each a slug by hand in the Studio, then run the migration again.',
    ...lines,
  ].join('\n')
}
