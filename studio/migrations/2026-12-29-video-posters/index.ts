/**
 * Asks the video-poster Function for a poster of every converted MP4 that has none (VIDEOTHUMBS,
 * docs/video-thumbnails-spec.md): MP4s made before posters existed. It sets the MP4 asset's
 * `videoPoster` to `requested`; that update starts the Function (deployed earlier in the same
 * workflow run), which makes the poster and sets it to `ready`. Safe to run twice: MP4s with a
 * current poster, a current failure or a run in progress are left alone. See changes.ts.
 */
import {at, defineMigration, set} from 'sanity/migrate'

import {MIGRATED_TYPES, MIGRATION_FILTER, posterRequest} from './changes.ts'

export default defineMigration({
  title: 'Ask for a poster of every converted MP4 that has none',
  documentTypes: [...MIGRATED_TYPES],
  filter: MIGRATION_FILTER,
  migrate: {
    document() {
      return [at('videoPoster', set(posterRequest(new Date())))]
    },
  },
})
