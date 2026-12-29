/**
 * VIDEOTHUMBS (docs/video-thumbnails-spec.md): video thumbnails in the Studio. The body editor
 * shows a converted video's poster placed like the site shows the video; previews (carousel items,
 * lists) use it as their media; the file field's "Converted videos" picker lists only the current
 * converted MP4s with their posters; the backfill migration asks for posters of MP4s without one.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, it} from 'node:test'

import {ThemeProvider} from '@sanity/ui'
import {evaluate, parse} from 'groq-js'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

import {
  CONVERTED_VIDEOS_PARAMS,
  CONVERTED_VIDEOS_QUERY,
  ConvertedVideoPicker,
  DEFAULT_FILE_SOURCE_NAME,
  fileSize,
  matchesSearch,
  opensConvertedVideoPicker,
  usedInTitles,
  withConvertedVideoPicker,
  type ConvertedVideo,
} from '../components/ConvertedVideoSource'
import type {ImageUrl} from '../components/ImageBlockPreview'
import {
  carouselPosterVideoId,
  POSTER_QUERY,
  PosterMedia,
  readyPoster,
  VideoBlockCard,
  VideoBlockEditorBlock,
  videoPreviewMedia,
  type CarouselPreviewItem,
  type VideoBlockValue,
} from '../components/VideoPoster'
import {POSTER_VERSION, type PosterValue} from '../functions/video-poster/trigger'
import {CONVERTED_ASSET_SETTINGS_FIELD, SETTINGS_VERSION} from '../functions/video-to-mp4/settings'
import migration from '../migrations/2026-12-29-video-posters'
import {MIGRATION_FILTER, posterRequest} from '../migrations/2026-12-29-video-posters/changes'
import {carousel} from '../schemaTypes/objects/carousel'
import {carouselVideo, video} from '../schemaTypes/objects/video'
import {studioTheme} from '../theme/theme'

const MP4 = 'file-2222222222222222222222222222222222222222-mp4'
const MOV = 'file-1111111111111111111111111111111111111111-mov'
const PORTRAIT_POSTER = 'image-aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111-540x960-jpg'
const LANDSCAPE_POSTER = 'image-bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222-960x540-jpg'

const ready = (ref = PORTRAIT_POSTER, size = {width: 540, height: 960}): PosterValue => ({
  _type: 'videoPoster',
  status: 'ready',
  version: POSTER_VERSION,
  asset: {_type: 'reference', _ref: ref},
  ...size,
})
const converted = (fields: Partial<VideoBlockValue> = {}): VideoBlockValue => ({
  file: {asset: {_ref: MP4}},
  original: {asset: {_ref: MOV}},
  conversion: {status: 'ready', sourceAssetId: MOV, outputAssetId: MP4, settingsVersion: SETTINGS_VERSION},
  ...fields,
})

function card(value: VideoBlockValue, poster: PosterValue | null | undefined, previewLayout?: string): string {
  return renderToStaticMarkup(
    createElement(
      ThemeProvider,
      {theme: studioTheme('production')},
      createElement(VideoBlockCard, {
        value,
        poster,
        previewLayout,
        buildImageUrl: (image, width) => `https://cdn.test/${image.asset._ref}?w=${width}`,
        fallback: () => createElement('span', null, 'Sanity default'),
      }),
    ),
  )
}

describe('video block in the body editor (VIDEOTHUMBS)', () => {
  it('shows a converted video as its poster, placed and sized like the site, with a play mark and caption', () => {
    const html = card(converted({layout: 'right', caption: 'Unlocking the door'}), ready())
    assert.match(html, /data-testid="video-block-preview"/)
    assert.match(html, /data-layout="right"/)
    assert.match(html, new RegExp(`src="https://cdn.test/${PORTRAIT_POSTER}\\?w=540"`))
    assert.match(html, /aspect-ratio:540 \/ 960/)
    // A portrait video on the right: the site's portrait width (300px), against the right side.
    assert.match(html, /width:min\(42%, 300px\);margin-left:24px/)
    assert.match(html, /data-sanity-icon="player-play"/)
    assert.match(html, /Unlocking the door/)
    assert.match(html, /Video: Ready/)
    assert.match(html, /Right/)
  })

  it('places a landscape full-width video like a full-width image', () => {
    const html = card(converted({layout: 'fullwidth'}), ready(LANDSCAPE_POSTER, {width: 960, height: 540}))
    assert.match(html, /data-layout="fullwidth"/)
    assert.match(html, /width:min\(100%, 800px\)/)
  })

  it("keeps Sanity's preview while converting, until the poster is made, after a failure, and inline", () => {
    const converting = converted({file: {asset: {_ref: MOV}}, conversion: {status: 'processing', sourceAssetId: MOV}})
    assert.equal(card(converting, ready()), '<span>Sanity default</span>')
    assert.equal(card(converted(), undefined), '<span>Sanity default</span>')
    assert.equal(card(converted(), null), '<span>Sanity default</span>')
    assert.equal(card(converted(), {status: 'processing', version: POSTER_VERSION}), '<span>Sanity default</span>')
    assert.equal(card(converted(), {status: 'failed', version: POSTER_VERSION, message: 'x'}), '<span>Sanity default</span>')
    assert.equal(card(converted(), ready(), 'inline'), '<span>Sanity default</span>')
  })

  it('reads the poster from the MP4 asset document', async () => {
    const tree = parse(POSTER_QUERY)
    const dataset = [{_id: MP4, _type: 'sanity.fileAsset', videoPoster: ready()}]
    assert.deepEqual(await (await evaluate(tree, {dataset, params: {id: MP4}})).get(), ready())
  })

  it('is the body video block, and carousel videos have the same file field and preview', () => {
    assert.equal(video.components?.block, VideoBlockEditorBlock)
    for (const type of [video, carouselVideo]) {
      const file = type.fields.find((field) => field.name === 'file') as {options?: {sources?: unknown[]; accept?: string}}
      // No field-level sources: they would replace Sanity's own source and with it "Upload".
      assert.equal(file.options?.sources, undefined, `${type.name} file sources`)
      assert.equal(file.options?.accept, 'video/*')
      assert.equal(type.preview?.select?.poster, 'file.asset.videoPoster')
    }
  })

  it("previews a converted video with its poster as the media, else the play icon", () => {
    const prepare = video.preview!.prepare!
    const base = {
      filename: 'Clip.mp4',
      fileAssetId: MP4,
      status: 'ready',
      sourceAssetId: MOV,
      outputAssetId: MP4,
      settingsVersion: SETTINGS_VERSION,
    }
    const withPoster = prepare({...base, poster: ready()} as never)
    assert.deepEqual(withPoster.media, {_type: 'image', asset: {_type: 'reference', _ref: PORTRAIT_POSTER}})
    const withoutPoster = prepare({...base, poster: undefined} as never)
    assert.equal(typeof withoutPoster.media, 'function')
    const converting = prepare({...base, fileAssetId: MOV, outputAssetId: undefined, status: 'processing', poster: ready()} as never)
    assert.equal(typeof converting.media, 'function', 'no poster while the file is the upload')
    assert.deepEqual(videoPreviewMedia(ready()), withPoster.media)
  })

  it('takes the poster size from the poster value, or from the image id', () => {
    assert.deepEqual(readyPoster(ready()), {ref: PORTRAIT_POSTER, width: 540, height: 960})
    assert.deepEqual(readyPoster({status: 'ready', asset: {_type: 'reference', _ref: LANDSCAPE_POSTER}}), {
      ref: LANDSCAPE_POSTER,
      width: 960,
      height: 540,
    })
    assert.equal(readyPoster({status: 'requested'}), null)
  })
})

describe('carousel block preview in the body editor (VIDEOTHUMBS)', () => {
  type Prepared = {title?: string; media?: unknown}
  const prepare = (carousel as unknown as {preview: {prepare: (value: Record<string, unknown>) => Prepared}}).preview
    .prepare
  const video = (fields: Partial<CarouselPreviewItem> = {}): CarouselPreviewItem => ({
    _type: 'carouselVideo',
    ...converted(),
    ...fields,
  })
  const image = {_type: 'carouselImage', asset: {_type: 'reference', _ref: 'image-c'}}
  const uploading = video({file: {asset: {_ref: MOV}}, conversion: {status: 'processing', sourceAssetId: MOV}})

  it("shows the first converted video's poster when the carousel has no image", () => {
    assert.equal(carouselPosterVideoId([uploading, video()]), MP4)
    const media = prepare({images: [video(), video()]}).media
    assert.equal(typeof media, 'function')
    assert.equal(media, prepare({images: [video()]}).media, 'the same component for the same MP4, so it stays mounted')
  })

  it('keeps an image as the thumbnail, and the carousel icon without a converted video', () => {
    assert.equal(carouselPosterVideoId([video(), image]), undefined)
    assert.deepEqual(prepare({images: [video(), image]}).media, image.asset)
    assert.equal(carouselPosterVideoId([uploading]), undefined)
    assert.equal(prepare({images: [uploading]}).media, undefined)
  })

  it('draws the poster cropped to the media box, and the fallback until there is one', () => {
    const url: ImageUrl = (value, width) => `https://cdn.test/${value.asset._ref}?w=${width}`
    const Fallback = () => createElement('span', {'data-testid': 'fallback'})
    const html = (poster: PosterValue | null | undefined) =>
      renderToStaticMarkup(createElement(PosterMedia, {poster, dimensions: {width: 33, height: 33}, buildImageUrl: url, fallback: Fallback}))
    const drawn = html(ready())
    assert.match(drawn, new RegExp(`src="https://cdn.test/${PORTRAIT_POSTER}\\?w=66"`))
    assert.match(drawn, /object-fit:cover/)
    for (const poster of [undefined, null, {status: 'processing'} as PosterValue]) {
      assert.match(html(poster), /data-testid="fallback"/)
    }
  })
})

describe('"Converted videos" picker (VIDEOTHUMBS)', () => {
  const asset = (id: string, fields: Record<string, unknown>) => ({
    _id: id,
    _type: 'sanity.fileAsset',
    mimeType: 'video/mp4',
    source: {name: 'video-to-mp4', id: MOV},
    [CONVERTED_ASSET_SETTINGS_FIELD]: SETTINGS_VERSION,
    ...fields,
  })
  const dataset = [
    asset('file-new-mp4', {originalFilename: 'Door.mp4', _createdAt: '2026-12-20T00:00:00Z', videoPoster: ready()}),
    asset('file-old-mp4', {originalFilename: 'Scan.mp4', _createdAt: '2026-12-01T00:00:00Z'}),
    asset('file-older-settings-mp4', {[CONVERTED_ASSET_SETTINGS_FIELD]: 'h264-v1', _createdAt: '2026-12-21T00:00:00Z'}),
    asset('file-upload-mp4', {source: undefined, _createdAt: '2026-12-22T00:00:00Z'}),
    {_id: MOV, _type: 'sanity.fileAsset', mimeType: 'video/quicktime', source: {name: 'video-to-mp4-original'}, _createdAt: '2026-12-23T00:00:00Z'},
    {_id: 'blogPost-1', _type: 'blogPost', title: 'BLE post', body: [{_type: 'video', _key: 'v', file: {asset: {_type: 'reference', _ref: 'file-new-mp4'}}}]},
    {_id: 'drafts.blogPost-1', _type: 'blogPost', title: 'BLE post', body: [{_type: 'video', _key: 'v', file: {asset: {_type: 'reference', _ref: 'file-new-mp4'}}}]},
  ]

  it('lists only MP4s converted with the current settings, newest first, with poster and where they are used', async () => {
    const tree = parse(CONVERTED_VIDEOS_QUERY, {params: CONVERTED_VIDEOS_PARAMS})
    const videos = (await (await evaluate(tree, {dataset, params: CONVERTED_VIDEOS_PARAMS})).get()) as ConvertedVideo[]
    assert.deepEqual(
      videos.map((v) => v._id),
      ['file-new-mp4', 'file-old-mp4'],
    )
    assert.deepEqual(videos[0]!.poster, ready())
    assert.deepEqual(usedInTitles(videos[0]!), ['BLE post'])
    assert.equal(videos[1]!.poster, null)
    assert.deepEqual(usedInTitles(videos[1]!), [])
  })

  it('shows sizes in MB, or KB under a megabyte', () => {
    assert.equal(fileSize(9_210_000), '9.2 MB')
    assert.equal(fileSize(42_090), '42 KB')
    assert.equal(fileSize(undefined), '')
  })

  it('searches by file name and by the title of a page that uses the video', () => {
    const door: ConvertedVideo = {_id: 'a', originalFilename: 'Door.mp4', usedIn: ['BLE post', null]}
    assert.equal(matchesSearch(door, ''), true)
    assert.equal(matchesSearch(door, 'door'), true)
    assert.equal(matchesSearch(door, 'ble POST'), true)
    assert.equal(matchesSearch(door, 'scan'), false)
  })

  it("opens for Select on video fields only, through Sanity's own file source, which keeps uploading", () => {
    const Default = () => null
    const uploader = class {} as never
    const other = {name: 'media-library', component: Default}
    const sources = withConvertedVideoPicker([{name: DEFAULT_FILE_SOURCE_NAME, title: 'Uploaded files', component: Default, Uploader: uploader}, other])
    assert.equal(sources.length, 2)
    assert.equal(sources[1], other, 'other sources are left as they are')
    assert.equal(sources[0]!.name, DEFAULT_FILE_SOURCE_NAME)
    assert.equal(sources[0]!.Uploader, uploader, 'uploads still go through Sanity')

    const Wrapped = sources[0]!.component as (props: never) => unknown
    const props = (fields: Record<string, unknown>) =>
      ({selectionType: 'single', selectedAssets: [], onClose: () => undefined, onSelect: () => undefined, assetSource: sources[0], accept: 'video/*', assetType: 'file', ...fields}) as never
    assert.equal((Wrapped(props({action: 'select'})) as {type: unknown}).type, ConvertedVideoPicker)
    assert.equal((Wrapped(props({})) as {type: unknown}).type, ConvertedVideoPicker)
    assert.equal((Wrapped(props({action: 'upload'})) as {type: unknown}).type, Default, 'uploading')
    assert.equal((Wrapped(props({accept: '.stl'})) as {type: unknown}).type, Default, 'other file fields')
    assert.equal((Wrapped(props({accept: '.pdf,application/pdf'})) as {type: unknown}).type, Default)
    assert.equal(opensConvertedVideoPicker({accept: 'video/*', assetType: 'image'}), false)
  })

  it("is wired into the Studio's file sources (sanity.config.ts)", () => {
    const config = readFileSync(join(import.meta.dirname, '../sanity.config.ts'), 'utf8')
    assert.match(config, /file: \{assetSources: \(prev\) => withConvertedVideoPicker\(prev\)\}/)
  })
})

describe('video-posters migration (VIDEOTHUMBS)', () => {
  const mp4 = (id: string, fields: Record<string, unknown> = {}) => ({
    _id: id,
    _type: 'sanity.fileAsset',
    mimeType: 'video/mp4',
    source: {name: 'video-to-mp4', id: MOV},
    [CONVERTED_ASSET_SETTINGS_FIELD]: SETTINGS_VERSION,
    ...fields,
  })

  it('asks only for MP4s without a current poster, and leaves runs in progress alone', async () => {
    const dataset = [
      mp4('file-none-mp4'),
      mp4('file-old-mp4', {videoPoster: {status: 'ready', version: 'jpeg-v0'}}),
      mp4('file-requested-mp4', {videoPoster: {status: 'requested', version: POSTER_VERSION}}),
      mp4('file-ready-mp4', {videoPoster: ready()}),
      mp4('file-failed-mp4', {videoPoster: {status: 'failed', version: POSTER_VERSION}}),
      mp4('file-processing-mp4', {videoPoster: {status: 'processing', version: POSTER_VERSION}}),
      mp4('file-upload-mp4', {source: undefined}),
      {_id: MOV, _type: 'sanity.fileAsset', mimeType: 'video/quicktime'},
    ]
    const ids = await (await evaluate(parse(`*[${MIGRATION_FILTER}]._id`), {dataset})).get()
    assert.deepEqual(ids, ['file-none-mp4', 'file-old-mp4', 'file-requested-mp4'])
    assert.deepEqual(migration.documentTypes, ['sanity.fileAsset'])
    assert.equal(migration.filter, MIGRATION_FILTER)
  })

  it('sets the poster to requested with the current version', () => {
    const now = new Date('2026-12-29T12:00:00Z')
    assert.deepEqual(posterRequest(now), {
      _type: 'videoPoster',
      status: 'requested',
      version: POSTER_VERSION,
      updatedAt: '2026-12-29T12:00:00.000Z',
    })
    const mutations = (migration.migrate as {document: (doc: unknown, context: unknown) => unknown}).document(mp4('file-none-mp4'), {})
    assert.match(JSON.stringify(mutations), /"videoPoster"/)
    assert.match(JSON.stringify(mutations), /"requested"/)
  })
})
