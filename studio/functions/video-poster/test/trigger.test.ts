/**
 * VIDEOTHUMBS: which asset documents the video-poster Function works on. The Blueprint filter is
 * evaluated with groq-js against the same cases as needsPoster, so the two never disagree.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {evaluate, parse} from 'groq-js'

import {CONVERTED_ASSET_SETTINGS_FIELD, CONVERTED_ASSET_SOURCE_NAME, SETTINGS_VERSION} from '../../video-to-mp4/settings'
import {
  needsPoster,
  POSTER_FIELD,
  POSTER_VERSION,
  STALE_PROCESSING_SECONDS,
  VIDEO_POSTER_FILTER,
  type Mp4Asset,
  type PosterValue,
} from '../trigger'

const NOW = new Date('2026-12-29T12:00:00.000Z')
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString()

const mp4 = (fields: Partial<Mp4Asset> = {}): Mp4Asset => ({
  _id: 'file-2222222222222222222222222222222222222222-mp4',
  _type: 'sanity.fileAsset',
  mimeType: 'video/mp4',
  url: 'https://cdn.sanity.io/files/p/staging/2222.mp4',
  source: {name: CONVERTED_ASSET_SOURCE_NAME, id: 'file-1111-mov'},
  [CONVERTED_ASSET_SETTINGS_FIELD]: SETTINGS_VERSION,
  ...fields,
})
const poster = (fields: PosterValue): Pick<Mp4Asset, typeof POSTER_FIELD> => ({[POSTER_FIELD]: {_type: 'videoPoster', ...fields}})

async function filterMatches(asset: Mp4Asset, dataset = 'staging'): Promise<boolean> {
  const tree = parse(`*[${VIDEO_POSTER_FILTER}]._id`)
  const ids = await (await evaluate(tree, {dataset: [asset], sanity: {projectId: 'j3vdh6ti', dataset}, timestamp: NOW})).get()
  return (ids as string[]).includes(asset._id)
}

const cases: {name: string; asset: Mp4Asset; needs: boolean}[] = [
  {name: 'a converted MP4 without a poster', asset: mp4(), needs: true},
  {name: 'the backfill asks for one', asset: mp4(poster({status: 'requested', version: POSTER_VERSION})), needs: true},
  {
    name: 'a poster made with an older version',
    asset: mp4(poster({status: 'ready', version: 'jpeg-v0', asset: {_type: 'reference', _ref: 'image-a-10x10-jpg'}})),
    needs: true,
  },
  {
    name: 'a failure under an older version',
    asset: mp4(poster({status: 'failed', version: 'jpeg-v0'})),
    needs: true,
  },
  {
    name: 'a run that died (processing, stale)',
    asset: mp4(poster({status: 'processing', version: POSTER_VERSION, updatedAt: ago(STALE_PROCESSING_SECONDS + 1)})),
    needs: true,
  },
  {
    name: 'a run is making it (processing, fresh)',
    asset: mp4(poster({status: 'processing', version: POSTER_VERSION, updatedAt: ago(30)})),
    needs: false,
  },
  {
    name: 'a current poster',
    asset: mp4(poster({status: 'ready', version: POSTER_VERSION, asset: {_type: 'reference', _ref: 'image-a-10x10-jpg'}})),
    needs: false,
  },
  {name: 'a failure with the current version', asset: mp4(poster({status: 'failed', version: POSTER_VERSION})), needs: false},
  {
    name: 'the upload itself, before the converter records its settings',
    asset: mp4({[CONVERTED_ASSET_SETTINGS_FIELD]: undefined}),
    needs: false,
  },
  {name: 'an MP4 someone uploaded (not converted)', asset: mp4({source: undefined}), needs: false},
  {name: 'an original upload', asset: mp4({mimeType: 'video/quicktime', source: {name: 'video-original'}}), needs: false},
  {name: 'an image asset', asset: mp4({_type: 'sanity.imageAsset'}), needs: false},
]

describe('video-poster trigger (VIDEOTHUMBS)', () => {
  for (const {name, asset, needs} of cases) {
    it(`${needs ? 'makes' : 'skips'} a poster: ${name}`, async () => {
      assert.equal(needsPoster(asset, NOW), needs, 'needsPoster')
      assert.equal(await filterMatches(asset), needs, 'Blueprint filter')
    })
  }

  it('works in production and staging only', async () => {
    assert.equal(await filterMatches(mp4(), 'production'), true)
    assert.equal(await filterMatches(mp4(), 'development'), false)
  })

  it('never matches its own writes: processing, ready and failed with the current version', async () => {
    for (const status of ['processing', 'ready', 'failed'] as const) {
      const asset = mp4(poster({status, version: POSTER_VERSION, updatedAt: NOW.toISOString()}))
      assert.equal(await filterMatches(asset), false, status)
    }
  })
})
