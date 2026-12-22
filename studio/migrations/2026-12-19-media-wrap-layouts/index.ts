/**
 * Moves every Full-width or unset image and video in blog post and project bodies to the side,
 * alternating Left, Right, Left… down each body, drafts included, so the paragraphs after them wrap
 * around them (MediaWrap on the site). Safe to run twice: it only touches documents that still
 * have a Full-width or unset image or video. See changes.ts.
 */
import {at, defineMigration, set} from 'sanity/migrate'

import {mediaLayoutChanges, MIGRATED_TYPES, MIGRATION_FILTER, type MigratedDocument} from './changes.ts'

export default defineMigration({
  title: 'Alternate body images and videos Left and Right so text wraps around them',
  documentTypes: [...MIGRATED_TYPES],
  filter: MIGRATION_FILTER,
  migrate: {
    document(document) {
      return mediaLayoutChanges(document as unknown as MigratedDocument).map(({key, index, layout}) =>
        at(['body', key ? {_key: key} : index, 'layout'], set(layout)),
      )
    },
  },
})
