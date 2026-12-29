/**
 * When the video-poster Function runs (VIDEOTHUMBS, docs/video-thumbnails-spec.md).
 *
 * It works on asset documents, not content documents: every MP4 the video-to-mp4 Function makes
 * (`source.name` CONVERTED_ASSET_SOURCE_NAME) gets a poster, a still frame saved as a JPEG image
 * asset and linked from the MP4's asset document in POSTER_FIELD. The Studio shows it as the
 * video's thumbnail in the body editor, in carousels and in the "Converted videos" picker; one
 * poster serves every block that uses the MP4.
 *
 * An MP4 NEEDS A POSTER when it is a converted MP4 whose converter has finished with it (the
 * settings field is set right after the upload, so the upload's own `create` event is skipped and
 * only that update starts a run) and its POSTER_FIELD is not done with the current POSTER_VERSION:
 * - missing (a new MP4, or one made before posters existed),
 * - `requested` (the backfill migration asks for one),
 * - made with an older POSTER_VERSION (a change to how posters are made),
 * - or `processing` for longer than STALE_PROCESSING_SECONDS (a run that died).
 * `ready` and `failed` with the current version are done. A failure is not retried by itself: a
 * new POSTER_VERSION, or setting the field to `requested` again, retries it.
 *
 * Recursion guard: every patch the Function writes sets POSTER_FIELD to `processing` (fresh),
 * `ready` or `failed` with the current version, none of which matches the filter.
 * test/trigger.test.ts evaluates the filter with groq-js against the same cases as needsPoster.
 */
import {CONVERTED_ASSET_SETTINGS_FIELD, CONVERTED_ASSET_SOURCE_NAME, OUTPUT_MIME_TYPE} from '../video-to-mp4/settings'

/** Field on the MP4's asset document that holds its poster and the poster's status. */
export const POSTER_FIELD = 'videoPoster'

/**
 * How posters are made: the most representative of the first THUMBNAIL_FRAMES frames, at most
 * POSTER_MAX_DIMENSION px on its longer side, JPEG. Change it when that changes: every MP4 then
 * gets a new poster on its next update (or by a migration that sets `requested`).
 */
export const POSTER_VERSION = 'jpeg-thumb60-max960-v1'

/** `source.name` of the poster image assets (other Functions leave them alone). */
export const POSTER_SOURCE_NAME = 'video-poster'

/** Datasets the Function works in. */
export const VIDEO_POSTER_DATASETS = ['production', 'staging'] as const

/** Blueprint `timeout` of the Function, in seconds. A poster reads a few seconds of video. */
export const FUNCTION_TIMEOUT_SECONDS = 120

/** A `processing` mark older than this belongs to a run that can no longer be alive. */
export const STALE_PROCESSING_SECONDS = FUNCTION_TIMEOUT_SECONDS + 5 * 60

export const POSTER_STATUSES = ['requested', 'processing', 'ready', 'failed'] as const
export type PosterStatus = (typeof POSTER_STATUSES)[number]

/** POSTER_FIELD on an MP4's asset document. `asset` is set when `ready`. */
export interface PosterValue {
  _type?: 'videoPoster'
  status?: PosterStatus | string
  version?: string
  /** The poster image asset. */
  asset?: {_type: 'reference'; _ref: string}
  width?: number
  height?: number
  message?: string
  updatedAt?: string
}

/** The fields of an MP4 asset document the Function reads. */
export interface Mp4Asset {
  _id: string
  _type: string
  _rev?: string
  url?: string
  mimeType?: string
  originalFilename?: string
  source?: {name?: string; id?: string}
  [CONVERTED_ASSET_SETTINGS_FIELD]?: unknown
  [POSTER_FIELD]?: PosterValue
}

const groqString = (value: string) => JSON.stringify(value)

/** GROQ condition: the asset is an MP4 the converter made and has finished with. */
export const CONVERTED_MP4_PREDICATE = [
  `_type == "sanity.fileAsset"`,
  `source.name == ${groqString(CONVERTED_ASSET_SOURCE_NAME)}`,
  `mimeType == ${groqString(OUTPUT_MIME_TYPE)}`,
  `defined(${CONVERTED_ASSET_SETTINGS_FIELD})`,
].join(' && ')

/** GROQ condition: the poster is done with the current version (ready, or failed for good). */
export const POSTER_DONE_PREDICATE = `(${POSTER_FIELD}.version == ${groqString(POSTER_VERSION)} && ${POSTER_FIELD}.status in ["ready", "failed"])`

/** GROQ condition: a run is making the poster now. */
export const POSTER_PROCESSING_PREDICATE =
  `(${POSTER_FIELD}.status == "processing" && ` +
  `coalesce(dateTime(${POSTER_FIELD}.updatedAt) > dateTime(now()) - ${STALE_PROCESSING_SECONDS}, false))`

/** Blueprint filter: converted MP4s in the watched datasets that need a poster. */
export const VIDEO_POSTER_FILTER = [
  `sanity::dataset() in [${VIDEO_POSTER_DATASETS.map(groqString).join(', ')}]`,
  CONVERTED_MP4_PREDICATE,
  `!${POSTER_DONE_PREDICATE}`,
  `!${POSTER_PROCESSING_PREDICATE}`,
].join(' && ')

export const VIDEO_POSTER_PROJECTION = '{_id, _type}'

export interface PosterEventData {
  _id: string
  _type: string
}

/** Whether the asset is an MP4 the converter made and has finished with (CONVERTED_MP4_PREDICATE). */
export function isConvertedMp4(asset: Mp4Asset | null | undefined): asset is Mp4Asset {
  return (
    asset?._type === 'sanity.fileAsset' &&
    asset.source?.name === CONVERTED_ASSET_SOURCE_NAME &&
    asset.mimeType === OUTPUT_MIME_TYPE &&
    asset[CONVERTED_ASSET_SETTINGS_FIELD] !== undefined &&
    asset[CONVERTED_ASSET_SETTINGS_FIELD] !== null
  )
}

/** The same rule as VIDEO_POSTER_FILTER, in code: the handler never relies on the filter alone. */
export function needsPoster(asset: Mp4Asset | null | undefined, now: Date): boolean {
  if (!isConvertedMp4(asset)) return false
  const poster = asset[POSTER_FIELD]
  if (poster?.version === POSTER_VERSION && (poster.status === 'ready' || poster.status === 'failed')) return false
  if (poster?.status === 'processing') {
    const at = poster.updatedAt ? Date.parse(poster.updatedAt) : Number.NaN
    if (Number.isFinite(at) && at > now.getTime() - STALE_PROCESSING_SECONDS * 1000) return false
  }
  return true
}
