/**
 * The Sanity side of a run: the asset store, and the poster maker that grabs the frame with the
 * bundled ffmpeg and uploads it as an image asset.
 */
import {createReadStream} from 'node:fs'
import {mkdtemp, rm, stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import type {SanityClient} from '@sanity/client'

import {uploadAsset} from '../privacy/upload'
import {runFfmpeg} from '../video-to-mp4/ffmpeg'
import {startRangeProxy} from '../video-to-mp4/range-proxy'
import type {MadePoster, PosterMaker, PosterStore} from './orchestrator'
import {posterFfmpegArgs, posterFilename, POSTER_MIME_TYPE} from './poster'
import {POSTER_SOURCE_NAME, type Mp4Asset} from './trigger'

export function createSanityPosterStore(client: SanityClient): PosterStore {
  return {
    async getAsset(id) {
      return client.getDocument<Mp4Asset & {_rev: string}>(id).then((doc) => doc ?? null)
    },
    async setIfRevision(id, revision, set) {
      try {
        await client.patch(id).ifRevisionId(revision).set(set).commit({visibility: 'sync'})
        return 'ok'
      } catch (error) {
        if ((error as {statusCode?: number})?.statusCode === 409) return 'conflict'
        throw error
      }
    },
  }
}

export function createSanityPosterMaker(
  client: SanityClient,
  options: {ffmpeg: () => Promise<string>; deadline: number; log: (message: string) => void},
): PosterMaker {
  return {
    async make(asset: Mp4Asset): Promise<MadePoster> {
      if (!asset.url) throw new Error(`${asset._id} has no URL`)
      const ffmpegPath = await options.ffmpeg()
      const dir = await mkdtemp(join(tmpdir(), 'video-poster-'))
      // The static ffmpeg can't resolve host names in the Function, so it reads the MP4 through
      // the converter's local range proxy (only the start of the file is fetched).
      const proxy = await startRangeProxy(asset.url)
      try {
        const output = join(dir, 'poster.jpg')
        const run = await runFfmpeg(ffmpegPath, posterFfmpegArgs(proxy.url, output), options.deadline)
        if (run.killedAtDeadline) throw new Error('ffmpeg ran out of time')
        if (run.code !== 0) {
          throw new Error(`ffmpeg exited with ${run.code ?? run.signal}: ${run.stderr.trim().split('\n').slice(-3).join(' ')}`)
        }
        const bytes = await stat(output).then((s) => s.size, () => 0)
        if (bytes === 0) throw new Error('ffmpeg wrote no frame')
        const image = await uploadAsset(client, 'image', createReadStream(output), {
          filename: posterFilename(asset.originalFilename, asset._id),
          contentType: POSTER_MIME_TYPE,
          source: {name: POSTER_SOURCE_NAME, id: asset._id},
          // Only what the Studio needs; never EXIF or location (the JPEG has none anyway).
          extract: ['lqip'],
        })
        const dimensions = (image.metadata as {dimensions?: {width?: number; height?: number}} | undefined)?.dimensions
        if (!dimensions?.width || !dimensions.height) throw new Error(`the poster ${image._id} has no dimensions`)
        options.log(
          `${asset._id} -> ${image._id} (${dimensions.width}x${dimensions.height}, ${bytes} bytes, ffmpeg ${run.wallMs} ms, ${proxy.stats.bytes} bytes read)`,
        )
        return {assetId: image._id, width: dimensions.width, height: dimensions.height}
      } finally {
        await proxy.close()
        await rm(dir, {recursive: true, force: true})
      }
    },
  }
}
