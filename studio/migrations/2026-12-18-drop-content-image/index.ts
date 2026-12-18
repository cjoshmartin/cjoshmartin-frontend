/**
 * Drops the Content image field (REP-240, phase 4). A project's Content image becomes its Preview
 * image, then the field is removed from projects and blog posts, drafts included. Safe to run
 * twice: it only touches documents that still have the field. See changes.ts.
 */
import {at, defineMigration, set, unset} from 'sanity/migrate'

import {
  contentImageChanges,
  type MigratedDocument,
  MIGRATED_TYPES,
  MIGRATION_FILTER,
} from './changes.ts'

export default defineMigration({
  title: 'Copy each project’s Content image over its Preview image, then remove Content image',
  documentTypes: [...MIGRATED_TYPES],
  filter: MIGRATION_FILTER,
  migrate: {
    document(document) {
      const changes = contentImageChanges(document as unknown as MigratedDocument)
      if (!changes) return []
      return [
        ...(changes.previewImage ? [at('previewImage', set(changes.previewImage))] : []),
        at('contentImage', unset()),
      ]
    },
  },
})
