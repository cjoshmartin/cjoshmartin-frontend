/**
 * Sanity Function: gives every MP4 the video-to-mp4 Function makes a poster, a still frame saved
 * as a JPEG image asset and linked from the MP4's asset document (VIDEOTHUMBS,
 * docs/video-thumbnails-spec.md). The Studio shows it as the video's thumbnail.
 *
 * Triggered (see ../../sanity.blueprint.ts and ./trigger.ts) on create and update of a converted
 * MP4's asset document that has no current poster, in production or staging. One run handles that
 * one asset (orchestrator.ts).
 */
import {randomUUID} from 'node:crypto'

import {createClient} from '@sanity/client'
import {documentEventHandler} from '@sanity/functions'

import {FFMPEG_LINUX_ARM64_SHA256, ffmpegStaticPath, verifyFfmpegBinary} from '../video-to-mp4/ffmpeg'
import {runVideoPoster} from './orchestrator'
import {createSanityPosterMaker, createSanityPosterStore} from './sanity'
import {FUNCTION_TIMEOUT_SECONDS, needsPoster, type PosterEventData} from './trigger'

const API_VERSION = '2025-02-19'

/** ffmpeg is stopped this long before the Function timeout, so the failure can still be recorded. */
const DEADLINE_MARGIN_SECONDS = 20

export const handler = documentEventHandler<PosterEventData>(async ({context, event}) => {
  const startedAt = Date.now()
  const runId = randomUUID()
  const assetId = event.data._id
  const log = (message: string) => console.log(`[${runId.slice(0, 8)}] ${message}`)
  const client = createClient({...context.clientOptions, apiVersion: API_VERSION, useCdn: false})
  const store = createSanityPosterStore(client)

  if (context.local === true) {
    // `sanity functions test`: report what a deployed run would do, without writing.
    const asset = await store.getAsset(assetId)
    log(
      asset
        ? needsPoster(asset, new Date())
          ? `${assetId}: would make a poster (local run, nothing written)`
          : `${assetId}: has a current poster, or isn't a converted MP4`
        : `${assetId}: asset not found`,
    )
    return
  }

  const maker = createSanityPosterMaker(client, {
    ffmpeg: async () => verifyFfmpegBinary(await ffmpegStaticPath(), FFMPEG_LINUX_ARM64_SHA256),
    deadline: startedAt + (FUNCTION_TIMEOUT_SECONDS - DEADLINE_MARGIN_SECONDS) * 1000,
    log,
  })
  const outcome = await runVideoPoster({store, maker, assetId, runId, log})
  const elapsed = `${((Date.now() - startedAt) / 1000).toFixed(1)} s`
  switch (outcome.kind) {
    case 'asset-missing':
      log(`${assetId}: no longer exists; nothing to do`)
      break
    case 'nothing-to-do':
      log(`${assetId}: has a current poster, or isn't a converted MP4`)
      break
    case 'claimed-elsewhere':
      log(`${assetId}: changed while this run started; the run for that change makes the poster`)
      break
    case 'superseded':
      log(`${assetId}: a newer request replaced this run's claim; its result was not recorded`)
      break
    case 'ready':
      log(`${assetId}: poster ${outcome.poster.assetId} in ${elapsed}`)
      break
    case 'failed':
      log(`${assetId}: failed in ${elapsed}: ${outcome.message}`)
      break
  }
})
