/**
 * The media-wrap-layouts migration: every Full-width or unset image and video in a blog post or
 * project body goes to the side, alternating Left, Right, Left… through the body's media; media
 * already Left or Right keeps its side; a second run changes nothing. The Studio's default layout
 * for new image and video blocks is Left. Nothing here reads a dataset.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import migration from '../migrations/2026-12-19-media-wrap-layouts'
import {
  type BodyItem,
  mediaLayoutChanges,
  MIGRATED_TYPES,
  MIGRATION_FILTER,
  type MigratedDocument,
} from '../migrations/2026-12-19-media-wrap-layouts/changes'
import {DEFAULT_IMAGE_LAYOUT} from '../schemaTypes/constants'
import {imageBlock} from '../schemaTypes/objects/image-block'
import {video} from '../schemaTypes/objects/video'

const paragraph = (key: string): BodyItem => ({_type: 'block', _key: key, style: 'normal', children: []})
const image = (key: string, layout?: string | null): BodyItem => ({
  _type: 'imageBlock',
  _key: key,
  asset: {_type: 'reference', _ref: `image-${key}-800x600-jpg`},
  ...(layout === undefined ? {} : {layout}),
})
const clip = (key: string, layout?: string | null): BodyItem => ({
  _type: 'video',
  _key: key,
  ...(layout === undefined ? {} : {layout}),
})

const post = (body: BodyItem[] | null | undefined, _id = 'blogPost-1'): MigratedDocument => ({_id, _type: 'blogPost', body})

describe('media-wrap-layouts: one document', () => {
  it('alternates Full-width images and unset videos Left, Right, Left… in body order', () => {
    const body = [
      image('a', 'fullwidth'),
      paragraph('p1'),
      clip('b'),
      paragraph('p2'),
      image('c', 'fullwidth'),
      paragraph('p3'),
      clip('d', null),
    ]
    assert.deepEqual(mediaLayoutChanges(post(body)), [
      {key: 'a', index: 0, layout: 'left'},
      {key: 'b', index: 2, layout: 'right'},
      {key: 'c', index: 4, layout: 'left'},
      {key: 'd', index: 6, layout: 'right'},
    ])
  })

  it('keeps media already Left or Right, and counts it in the alternation', () => {
    const body = [image('a', 'right'), paragraph('p1'), image('b', 'fullwidth'), clip('c', 'left'), clip('d')]
    assert.deepEqual(mediaLayoutChanges(post(body)), [
      {key: 'b', index: 2, layout: 'right'},
      {key: 'd', index: 4, layout: 'right'},
    ])
  })

  it('also moves media with no paragraph after it', () => {
    assert.deepEqual(mediaLayoutChanges(post([paragraph('p1'), image('a', 'fullwidth')])), [{key: 'a', index: 1, layout: 'left'}])
  })

  it('starts each document again at Left', () => {
    const body = [image('a', 'fullwidth'), image('b', 'fullwidth')]
    const expected = [
      {key: 'a', index: 0, layout: 'left'},
      {key: 'b', index: 1, layout: 'right'},
    ]
    assert.deepEqual(mediaLayoutChanges(post(body)), expected)
    assert.deepEqual(mediaLayoutChanges({_id: 'project-1', _type: 'project', body}), expected)
  })

  it('leaves text, code, YouTube, 3D models, dividers and carousels alone', () => {
    const body: BodyItem[] = [
      paragraph('p1'),
      {_type: 'code', _key: 'c', code: 'x'},
      {_type: 'youtube', _key: 'y', url: 'https://youtu.be/x'},
      {_type: 'stlModel', _key: 's'},
      {_type: 'divider', _key: 'd'},
      // A carousel is always full width, and its images have no layout.
      {_type: 'carousel', _key: 'k', images: [{_type: 'carouselImage', _key: 'i1'}, {_type: 'carouselImage', _key: 'i2'}]},
    ]
    assert.deepEqual(mediaLayoutChanges(post(body)), [])
  })

  it('does not count a carousel in the alternation', () => {
    const body: BodyItem[] = [image('a', 'fullwidth'), {_type: 'carousel', _key: 'k', images: []}, image('b', 'fullwidth')]
    assert.deepEqual(mediaLayoutChanges(post(body)), [
      {key: 'a', index: 0, layout: 'left'},
      {key: 'b', index: 2, layout: 'right'},
    ])
  })

  it('handles drafts and release versions the same way as published documents', () => {
    const body = [image('a', 'fullwidth'), clip('b')]
    const published = mediaLayoutChanges(post(body))
    for (const _id of ['drafts.blogPost-1', 'versions.r1.blogPost-1']) {
      assert.deepEqual(mediaLayoutChanges(post(body, _id)), published, _id)
    }
  })

  it('changes nothing once migrated (a second run), or without a body', () => {
    const body = [image('a', 'fullwidth'), paragraph('p1'), clip('b')]
    const migrated = body.map((item) => {
      const change = mediaLayoutChanges(post(body)).find(({key}) => key === item._key)
      return change ? {...item, layout: change.layout} : item
    })
    assert.deepEqual(mediaLayoutChanges(post(migrated)), [])
    assert.deepEqual(mediaLayoutChanges(post(null)), [])
    assert.deepEqual(mediaLayoutChanges(post(undefined)), [])
  })
})

describe('media-wrap-layouts: the migration', () => {
  const run = (document: MigratedDocument) =>
    JSON.parse(
      JSON.stringify((migration.migrate as {document: (doc: unknown, context: unknown) => unknown}).document(document, {})),
    )

  it('runs on blog posts and projects that still have Full-width or unset media', () => {
    assert.deepEqual(migration.documentTypes, ['blogPost', 'project'])
    assert.deepEqual([...MIGRATED_TYPES], ['blogPost', 'project'])
    assert.equal(migration.filter, MIGRATION_FILTER)
    assert.equal(
      MIGRATION_FILTER,
      'count(body[_type in ["imageBlock", "video"] && (!defined(layout) || layout == "fullwidth")]) > 0',
    )
  })

  it('sets each block’s layout by its key', () => {
    assert.deepEqual(run(post([image('a', 'fullwidth'), paragraph('p1'), clip('b')])), [
      {path: ['body', {_key: 'a'}, 'layout'], op: {type: 'set', value: 'left'}},
      {path: ['body', {_key: 'b'}, 'layout'], op: {type: 'set', value: 'right'}},
    ])
  })

  it('finds a block without a key by its index', () => {
    assert.deepEqual(run(post([paragraph('p1'), {_type: 'video'}])), [
      {path: ['body', 1, 'layout'], op: {type: 'set', value: 'left'}},
    ])
  })

  it('does nothing once migrated', () => {
    assert.deepEqual(run(post([image('a', 'left'), clip('b', 'right')])), [])
  })
})

describe('new image and video blocks', () => {
  const layoutField = (type: {fields?: unknown}) =>
    (type.fields as Array<{name: string; initialValue?: unknown}>).find((field) => field.name === 'layout')

  it('start as Left', () => {
    assert.equal(DEFAULT_IMAGE_LAYOUT, 'left')
    assert.equal(layoutField(imageBlock)?.initialValue, 'left')
    assert.equal(layoutField(video)?.initialValue, 'left')
  })
})
