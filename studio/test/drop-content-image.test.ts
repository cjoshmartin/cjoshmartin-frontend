/**
 * The drop-content-image migration (REP-240, phase 4): a project's Content image is copied over its
 * Preview image with its crop, focus point, alt text and caption, then removed; a blog post only
 * loses the field; a second run changes nothing. Nothing here reads a dataset.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import migration from '../migrations/2026-12-18-drop-content-image'
import {
  contentImageChanges,
  MIGRATED_TYPES,
  MIGRATION_FILTER,
  type MigratedDocument,
  type StoredImage,
} from '../migrations/2026-12-18-drop-content-image/changes'

const image = (ref: string, extra: Partial<StoredImage> = {}): StoredImage => ({
  _type: 'imageWithAlt',
  asset: {_type: 'reference', _ref: ref},
  ...extra,
})

const CONTENT = 'image-cccc-800x600-jpg'
const PREVIEW = 'image-pppp-640x480-png'
const crop = {_type: 'sanity.imageCrop', top: 0.1, bottom: 0, left: 0.05, right: 0}
const hotspot = {_type: 'sanity.imageHotspot', x: 0.4, y: 0.6, width: 0.5, height: 0.5}

const project = (fields: Partial<MigratedDocument>): MigratedDocument => ({_id: 'project-1', _type: 'project', ...fields})

describe('drop-content-image: one document', () => {
  it("copies a project's Content image over its Preview image, with crop, focus point, alt and caption", () => {
    const content = image(CONTENT, {crop, hotspot, alt: 'Content alt', caption: 'Content caption'})
    assert.deepEqual(
      contentImageChanges(project({contentImage: content, previewImage: image(PREVIEW, {alt: 'Preview alt'})})),
      {previewImage: content, unsetContentImage: true},
    )
  })

  it("keeps the Preview image's alt text when the Content image has none", () => {
    const changes = contentImageChanges(
      project({contentImage: image(CONTENT, {alt: '  '}), previewImage: image(PREVIEW, {alt: 'Preview alt'})}),
    )
    assert.deepEqual(changes?.previewImage, image(CONTENT, {alt: 'Preview alt'}))
    const noAlt = contentImageChanges(project({contentImage: image(CONTENT, {alt: ''})}))
    assert.deepEqual(noAlt?.previewImage, image(CONTENT), 'no empty alt is written')
  })

  it('sets a Preview image on a project that had none', () => {
    assert.deepEqual(contentImageChanges(project({contentImage: image(CONTENT, {alt: 'A'})})), {
      previewImage: image(CONTENT, {alt: 'A'}),
      unsetContentImage: true,
    })
  })

  it('handles drafts and release versions the same way as published documents', () => {
    const fields = {contentImage: image(CONTENT, {alt: 'A'}), previewImage: image(PREVIEW)}
    const published = contentImageChanges(project(fields))
    for (const _id of ['drafts.project-1', 'versions.r1.project-1']) {
      assert.deepEqual(contentImageChanges(project({...fields, _id})), published, _id)
    }
  })

  it('only removes the field from a blog post, and from a Content image without an uploaded image', () => {
    assert.deepEqual(
      contentImageChanges({_id: 'blogPost-1', _type: 'blogPost', contentImage: image(CONTENT), previewImage: image(PREVIEW)}),
      {unsetContentImage: true},
    )
    assert.deepEqual(
      contentImageChanges(project({contentImage: {_type: 'imageWithAlt', alt: 'A'}, previewImage: image(PREVIEW)})),
      {unsetContentImage: true},
    )
  })

  it('changes nothing in a document without a Content image (a second run)', () => {
    assert.equal(contentImageChanges(project({previewImage: image(PREVIEW)})), undefined)
    assert.equal(contentImageChanges({_id: 'blogPost-1', _type: 'blogPost'}), undefined)
  })
})

describe('drop-content-image: the migration', () => {
  const run = (document: MigratedDocument) =>
    (migration.migrate as {document: (doc: unknown, context: unknown) => unknown}).document(document, {})

  it('runs on projects and blog posts that still have the field', () => {
    assert.deepEqual(migration.documentTypes, ['project', 'blogPost'])
    assert.deepEqual([...MIGRATED_TYPES], ['project', 'blogPost'])
    assert.equal(migration.filter, MIGRATION_FILTER)
    assert.equal(MIGRATION_FILTER, 'defined(contentImage)')
  })

  it('sets the Preview image and unsets the Content image of a project', () => {
    const content = image(CONTENT, {crop, alt: 'A'})
    const patches = JSON.parse(JSON.stringify(run(project({contentImage: content}))))
    assert.deepEqual(patches, [
      {path: ['previewImage'], op: {type: 'set', value: content}},
      {path: ['contentImage'], op: {type: 'unset'}},
    ])
  })

  it('only unsets the Content image of a blog post, and does nothing once migrated', () => {
    const blogPost = {_id: 'blogPost-1', _type: 'blogPost', contentImage: image(CONTENT)}
    assert.deepEqual(JSON.parse(JSON.stringify(run(blogPost))), [{path: ['contentImage'], op: {type: 'unset'}}])
    assert.deepEqual(run(project({previewImage: image(PREVIEW)})), [])
  })
})
