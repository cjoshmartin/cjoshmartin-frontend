/**
 * `imageWithAlt` hides its caption on images that only go into link previews: the site uses no
 * caption there.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {isLinkPreviewImageField} from '../schemaTypes/shared/link-preview-image'

describe('link-preview image captions', () => {
  it('are hidden on SEO images', () => {
    for (const type of ['homePage', 'blogPost', 'project', 'flexPage']) {
      assert.equal(isLinkPreviewImageField(['seo', 'image', 'caption'], type), true, type)
    }
  })

  it('are hidden on every image in Site settings', () => {
    assert.equal(isLinkPreviewImageField(['defaultImage', 'caption'], 'siteSettings'), true)
    assert.equal(isLinkPreviewImageField(['blogPage', 'image', 'caption'], 'siteSettings'), true)
  })

  it('stay on images that pages show', () => {
    assert.equal(isLinkPreviewImageField(['heroMedia', {_key: 'a1'}, 'caption'], 'blogPost'), false)
    assert.equal(isLinkPreviewImageField(['contentImage', 'caption'], 'project'), false)
    assert.equal(isLinkPreviewImageField(['previewImage', 'caption'], 'flexPage'), false)
    assert.equal(
      isLinkPreviewImageField(['body', {_key: 'b2'}, 'image', 'caption'], 'blogPost'),
      false,
    )
    assert.equal(isLinkPreviewImageField(['caption'], undefined), false)
  })
})
