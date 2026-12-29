/**
 * VIDEOTHUMBS: one run of the video-poster Function against an in-memory asset store, with a fake
 * poster maker (the real one grabs the frame with ffmpeg: test/poster.integration.ts).
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {CONVERTED_ASSET_SETTINGS_FIELD, CONVERTED_ASSET_SOURCE_NAME, SETTINGS_VERSION} from '../../video-to-mp4/settings'
import {runVideoPoster, type PosterMaker, type PosterStore} from '../orchestrator'
import {posterFfmpegArgs, posterFilename} from '../poster'
import {POSTER_FIELD, POSTER_VERSION, type Mp4Asset, type PosterValue} from '../trigger'

const ID = 'file-2222222222222222222222222222222222222222-mp4'
const NOW = new Date('2026-12-29T12:00:00.000Z')

type Stored = Mp4Asset & {_rev: string}

function memoryStore(initial: Mp4Asset | null) {
  let doc: Stored | null = initial ? {...initial, _rev: 'r0'} : null
  let revs = 0
  const writes: PosterValue[] = []
  const store: PosterStore & {
    doc: () => Stored | null
    writes: PosterValue[]
    /** Changes the document as another writer would (a new revision). */
    touch: (set: Record<string, unknown>) => void
  } = {
    async getAsset(id) {
      return doc && doc._id === id ? structuredClone(doc) : null
    },
    async setIfRevision(id, revision, set) {
      if (!doc || doc._id !== id || doc._rev !== revision) return 'conflict'
      doc = {...doc, ...set, _rev: `r${++revs}`}
      writes.push(structuredClone(set[POSTER_FIELD]) as PosterValue)
      return 'ok'
    },
    doc: () => doc,
    writes,
    touch(set) {
      if (doc) doc = {...doc, ...set, _rev: `r${++revs}`}
    },
  }
  return store
}

const mp4 = (fields: Partial<Mp4Asset> = {}): Mp4Asset => ({
  _id: ID,
  _type: 'sanity.fileAsset',
  mimeType: 'video/mp4',
  url: 'https://cdn.example/2222.mp4',
  originalFilename: 'Screen Recording.mp4',
  source: {name: CONVERTED_ASSET_SOURCE_NAME, id: 'file-1111-mov'},
  [CONVERTED_ASSET_SETTINGS_FIELD]: SETTINGS_VERSION,
  ...fields,
})

const maker = (make: PosterMaker['make']): PosterMaker & {calls: number} => {
  const wrapped = {
    calls: 0,
    async make(asset: Mp4Asset) {
      wrapped.calls += 1
      return make(asset)
    },
  }
  return wrapped
}

const run = (store: PosterStore, posterMaker: PosterMaker, runId = 'run-1') =>
  runVideoPoster({store, maker: posterMaker, assetId: ID, runId, now: () => NOW})

describe('video-poster run (VIDEOTHUMBS)', () => {
  it('claims the MP4, makes the poster and records it on the asset', async () => {
    const store = memoryStore(mp4())
    const make = maker(async () => ({assetId: 'image-aaaa-540x960-jpg', width: 540, height: 960}))
    const outcome = await run(store, make)

    assert.equal(outcome.kind, 'ready')
    assert.equal(make.calls, 1)
    assert.deepEqual(
      store.writes.map((w) => w.status),
      ['processing', 'ready'],
    )
    assert.deepEqual(store.doc()?.[POSTER_FIELD], {
      _type: 'videoPoster',
      status: 'ready',
      version: POSTER_VERSION,
      asset: {_type: 'reference', _ref: 'image-aaaa-540x960-jpg'},
      width: 540,
      height: 960,
      updatedAt: NOW.toISOString(),
    })
  })

  it('records a failure with its reason, so the asset is not retried in a loop', async () => {
    const store = memoryStore(mp4())
    const outcome = await run(store, maker(async () => Promise.reject(new Error('ffmpeg wrote no frame'))))
    assert.equal(outcome.kind, 'failed')
    const poster = store.doc()?.[POSTER_FIELD]
    assert.equal(poster?.status, 'failed')
    assert.equal(poster?.version, POSTER_VERSION)
    assert.match(poster?.message ?? '', /ffmpeg wrote no frame/)
  })

  it('does nothing for an MP4 with a current poster, or an asset that is not a converted MP4', async () => {
    const make = maker(async () => ({assetId: 'image-b-1x1-jpg', width: 1, height: 1}))
    const done = memoryStore(mp4({[POSTER_FIELD]: {status: 'ready', version: POSTER_VERSION}}))
    assert.equal((await run(done, make)).kind, 'nothing-to-do')
    const upload = memoryStore(mp4({source: undefined}))
    assert.equal((await run(upload, make)).kind, 'nothing-to-do')
    assert.equal((await run(memoryStore(null), make)).kind, 'asset-missing')
    assert.equal(make.calls, 0)
    assert.equal(done.writes.length + upload.writes.length, 0)
  })

  it('leaves the poster to the other run when the asset changed before its claim', async () => {
    const store = memoryStore(mp4())
    const original = store.getAsset.bind(store)
    let reads = 0
    store.getAsset = async (id) => {
      const doc = await original(id)
      // Another writer changes the asset right after this run read it.
      if (reads++ === 0) store.touch({note: 'changed'})
      return doc
    }
    const make = maker(async () => ({assetId: 'image-c-1x1-jpg', width: 1, height: 1}))
    assert.equal((await run(store, make)).kind, 'claimed-elsewhere')
    assert.equal(make.calls, 0)
  })

  it('does not overwrite a newer request that replaced its claim while it worked', async () => {
    const store = memoryStore(mp4())
    const make = maker(async () => {
      store.touch({[POSTER_FIELD]: {_type: 'videoPoster', status: 'requested', version: POSTER_VERSION}})
      return {assetId: 'image-d-1x1-jpg', width: 1, height: 1}
    })
    assert.equal((await run(store, make)).kind, 'superseded')
    assert.equal(store.doc()?.[POSTER_FIELD]?.status, 'requested')
  })

  it('still records its result when something else changed the asset meanwhile', async () => {
    const store = memoryStore(mp4())
    const make = maker(async () => {
      store.touch({note: 'unrelated'})
      return {assetId: 'image-e-1x1-jpg', width: 1, height: 1}
    })
    assert.equal((await run(store, make)).kind, 'ready')
    assert.equal(store.doc()?.[POSTER_FIELD]?.status, 'ready')
  })
})

describe('poster settings (VIDEOTHUMBS)', () => {
  it('picks a representative early frame, fits it in 960px, as a JPEG without metadata', () => {
    const args = posterFfmpegArgs('http://127.0.0.1:1/input', '/tmp/p.jpg')
    const vf = args[args.indexOf('-vf') + 1]
    assert.match(vf!, /^thumbnail=60,scale=w='min\(iw,960\)':h='min\(ih,960\)':force_original_aspect_ratio=decrease/)
    assert.deepEqual(args.slice(args.indexOf('-frames:v'), args.indexOf('-frames:v') + 2), ['-frames:v', '1'])
    assert.deepEqual(args.slice(args.indexOf('-map_metadata'), args.indexOf('-map_metadata') + 2), ['-map_metadata', '-1'])
    assert.equal(args.at(-1), '/tmp/p.jpg')
  })

  it('names the poster after the video', () => {
    assert.equal(posterFilename('Screen Recording.mp4', ID), 'Screen Recording-poster.jpg')
    assert.equal(posterFilename(undefined, ID), `${ID}-poster.jpg`)
  })
})
