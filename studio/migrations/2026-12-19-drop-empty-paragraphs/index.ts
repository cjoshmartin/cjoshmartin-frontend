/**
 * Removes every empty paragraph from blog post and project bodies, drafts included: the blank
 * blocks Wagtail's editor left between images, videos and text. Safe to run twice: it only touches
 * documents that still have a paragraph with no text. See changes.ts.
 */
import {at, defineMigration, truncate, unset} from 'sanity/migrate'

import {emptyParagraphs, MIGRATED_TYPES, MIGRATION_FILTER, type MigratedDocument} from './changes.ts'

export default defineMigration({
  title: 'Remove empty paragraphs from blog post and project bodies',
  documentTypes: [...MIGRATED_TYPES],
  filter: MIGRATION_FILTER,
  migrate: {
    document(document) {
      const empty = emptyParagraphs(document as unknown as MigratedDocument)
      const byKey = empty.filter(({key}) => key).map(({key}) => at(['body', {_key: key!}], unset()))
      // A block without a key (Portable Text always has one, but just in case) is removed by its
      // position, last first, so removing one doesn't shift the next.
      const byIndex = empty
        .filter(({key}) => !key)
        .reverse()
        .map(({index}) => at('body', truncate(index, index + 1)))
      // Removals by position go first, while the positions still match the body they were counted
      // in; removals by key don't depend on positions.
      return [...byIndex, ...byKey]
    },
  },
})
