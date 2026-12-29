/**
 * What one run of the video-poster Function does for one MP4 asset, independent of the Sanity
 * client and of ffmpeg (both are passed in), so it can be tested with an in-memory store.
 *
 * 1. Read the asset and check that it needs a poster (needsPoster, trigger.ts).
 * 2. Claim it: set POSTER_FIELD to `processing` (with this run's id), guarded by the revision that
 *    was read. If the asset changed meanwhile, stop: that change is itself an event, and its run
 *    claims it instead, so two runs never make the same poster.
 * 3. Make the poster (the maker grabs the frame and uploads the JPEG as an image asset).
 * 4. Record it: `ready` with the image reference and its size, or `failed` with why. Written only
 *    while this run's claim is still there (re-read on a conflict), so a newer request is never
 *    overwritten.
 */
import {POSTER_FIELD, POSTER_VERSION, needsPoster, type Mp4Asset, type PosterValue} from './trigger'

export interface PosterStore {
  /** The asset document with this id, or null. Strongly consistent. */
  getAsset(id: string): Promise<(Mp4Asset & {_rev: string}) | null>
  /** Sets the fields only if the document still has `revision`. */
  setIfRevision(id: string, revision: string, set: Record<string, unknown>): Promise<'ok' | 'conflict'>
}

export interface MadePoster {
  /** The poster's image asset id. */
  assetId: string
  width: number
  height: number
}

export interface PosterMaker {
  make(asset: Mp4Asset): Promise<MadePoster>
}

export type PosterOutcome =
  | {kind: 'asset-missing'}
  | {kind: 'nothing-to-do'}
  | {kind: 'claimed-elsewhere'}
  | {kind: 'ready'; poster: MadePoster}
  | {kind: 'failed'; message: string}
  | {kind: 'superseded'}

/** How many times the result is written again after the asset changed under it. */
const MAX_RESULT_ATTEMPTS = 3

const MAX_MESSAGE_LENGTH = 600

export async function runVideoPoster({
  store,
  maker,
  assetId,
  runId,
  now = () => new Date(),
  log = () => undefined,
}: {
  store: PosterStore
  maker: PosterMaker
  assetId: string
  runId: string
  now?: () => Date
  log?: (message: string) => void
}): Promise<PosterOutcome> {
  const asset = await store.getAsset(assetId)
  if (!asset) return {kind: 'asset-missing'}
  if (!needsPoster(asset, now())) return {kind: 'nothing-to-do'}

  const claim: PosterValue & {runId: string} = {
    _type: 'videoPoster',
    status: 'processing',
    version: POSTER_VERSION,
    updatedAt: now().toISOString(),
    runId,
  }
  if ((await store.setIfRevision(assetId, asset._rev, {[POSTER_FIELD]: claim})) === 'conflict') {
    return {kind: 'claimed-elsewhere'}
  }

  let result: PosterValue
  let outcome: PosterOutcome
  try {
    const poster = await maker.make(asset)
    result = {
      _type: 'videoPoster',
      status: 'ready',
      version: POSTER_VERSION,
      asset: {_type: 'reference', _ref: poster.assetId},
      width: poster.width,
      height: poster.height,
      updatedAt: now().toISOString(),
    }
    outcome = {kind: 'ready', poster}
  } catch (error) {
    const message = `The poster could not be made: ${(error as Error)?.message ?? String(error)}`.slice(
      0,
      MAX_MESSAGE_LENGTH,
    )
    log(`${assetId}: ${message}`)
    result = {_type: 'videoPoster', status: 'failed', version: POSTER_VERSION, message, updatedAt: now().toISOString()}
    outcome = {kind: 'failed', message}
  }

  for (let attempt = 0; attempt < MAX_RESULT_ATTEMPTS; attempt += 1) {
    const current = await store.getAsset(assetId)
    const held = current?.[POSTER_FIELD] as (PosterValue & {runId?: string}) | undefined
    if (!current || held?.status !== 'processing' || held.runId !== runId) return {kind: 'superseded'}
    if ((await store.setIfRevision(assetId, current._rev, {[POSTER_FIELD]: result})) === 'ok') return outcome
  }
  return {kind: 'superseded'}
}
