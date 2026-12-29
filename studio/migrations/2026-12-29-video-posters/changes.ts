/**
 * Which MP4 assets the video-posters migration asks a poster for, and what it writes. The filter
 * is the video-poster Function's own rule (functions/video-poster/trigger.ts), without the age of
 * a `processing` mark (a migration filter has no now()): a run in progress is left alone.
 */
import {
  CONVERTED_MP4_PREDICATE,
  POSTER_DONE_PREDICATE,
  POSTER_FIELD,
  POSTER_VERSION,
  type PosterValue,
} from '../../functions/video-poster/trigger'

export const MIGRATED_TYPES = ['sanity.fileAsset'] as const

export const MIGRATION_FILTER = `${CONVERTED_MP4_PREDICATE} && !${POSTER_DONE_PREDICATE} && ${POSTER_FIELD}.status != "processing"`

/** The `videoPoster` value that asks the Function for a poster. */
export function posterRequest(now: Date): PosterValue {
  return {_type: 'videoPoster', status: 'requested', version: POSTER_VERSION, updatedAt: now.toISOString()}
}
