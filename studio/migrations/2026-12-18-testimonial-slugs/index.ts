/**
 * Gives every testimonial without a slug `<first>-<last>` (REP-239), drafts included, so each has
 * its own page at /testimonials/<slug>. It reads every testimonial first and stops without writing
 * anything if two would get the same slug. Safe to run twice: testimonials that have a slug are left
 * alone. See changes.ts.
 */
import {at, defineMigration, patch, set} from 'sanity/migrate'

import {
  duplicatesMessage,
  MIGRATED_TYPES,
  planTestimonialSlugs,
  type SlugDocument,
} from './changes.ts'

export default defineMigration({
  title: 'Give each testimonial without a slug <first>-<last>',
  documentTypes: [...MIGRATED_TYPES],
  async *migrate(documents) {
    // Every testimonial, slug or not: a new slug must not clash with an existing one.
    const all: SlugDocument[] = []
    for await (const document of documents()) all.push(document as unknown as SlugDocument)

    const plan = planTestimonialSlugs(all)
    if (plan.duplicates.length > 0) throw new Error(duplicatesMessage(plan.duplicates))
    if (plan.unnamed.length > 0) {
      console.warn(`No name to make a slug from, left alone: ${plan.unnamed.join(', ')}`)
    }

    for (const {_id, slug} of plan.patches) {
      yield patch(_id, [at('slug', set({_type: 'slug', current: slug}))])
    }
  },
})
