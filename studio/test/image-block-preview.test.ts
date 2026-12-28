/**
 * Image blocks in the body editor show placed and sized as on the site (MEDIAWRAP follow-up):
 * left and right against that side at the site's width, full width centered, the caption under
 * the image. Sanity's own preview stretched every image to the editor's full width.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {ThemeProvider} from '@sanity/ui'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

import {
  FULL_MEDIA_MAX_HEIGHT,
  ImageBlockCard,
  ImageBlockEditorBlock,
  INLINE_IMAGE_WIDTH,
  PORTRAIT_MEDIA_MAX_HEIGHT,
  PORTRAIT_MEDIA_WIDTH,
  previewImageWidth,
  SIDE_MEDIA_MAX_HEIGHT,
  SIDE_MEDIA_SHARE,
  type ImageBlockValue,
} from '../components/ImageBlockPreview'
import {imageBlock} from '../schemaTypes/objects/image-block'
import {studioTheme} from '../theme/theme'

/**
 * The site's size rules, loaded when the test runs. A static import would make the Studio's type
 * check read the site's files.
 */
const SITE_MEDIA_HEIGHT = new URL('../../components/design-system/content/mediaHeight.ts', import.meta.url).href

const PHONE = 'image-ff31db8d2c5bb9b973a50c33e27e9d73ca1f47ab-1284x2778-png'
const DIAGRAM = 'image-8771d440b283d8eebfe7a6d49f38806dab2176ee-818x689-png'
const WIDE = 'image-c243240a73896f2403f4783f732451c2c8320026-2000x1000-jpg'

function preview(value: ImageBlockValue, previewLayout?: string, actions?: unknown): string {
  return renderToStaticMarkup(
    createElement(
      ThemeProvider,
      {theme: studioTheme('production')},
      createElement(ImageBlockCard, {
        value,
        previewLayout,
        actions: actions as never,
        buildImageUrl: (image, width) => `https://cdn.test/${image.asset._ref}?w=${width}`,
        fallback: () => createElement('span', null, 'Sanity default'),
      }),
    ),
  )
}

const file = (ref: string) => ({_ref: ref})

describe('image block preview in the body', () => {
  it("uses the site's size rules", async () => {
    const site = (await import(SITE_MEDIA_HEIGHT)) as Record<string, number>
    assert.equal(SIDE_MEDIA_MAX_HEIGHT, site.SIDE_MEDIA_MAX_HEIGHT)
    assert.equal(FULL_MEDIA_MAX_HEIGHT, site.FULL_MEDIA_MAX_HEIGHT)
    assert.equal(PORTRAIT_MEDIA_WIDTH, site.PORTRAIT_MEDIA_WIDTH)
    assert.equal(PORTRAIT_MEDIA_MAX_HEIGHT, site.PORTRAIT_MEDIA_MAX_HEIGHT)
    // Left and right media's share of the column is MediaWrap's default `mediaWidth`; full-width
    // images are never wider than the body's 800px rendition (INLINE_IMAGE_WIDTH in RichText.tsx).
    assert.equal(SIDE_MEDIA_SHARE, 0.42)
    assert.equal(INLINE_IMAGE_WIDTH, 800)
  })

  it('sizes each image as the site does', () => {
    const phone = {width: 1284, height: 2778}
    const diagram = {width: 818, height: 689}
    // A phone screenshot is 300px wide, beside text or full width.
    assert.equal(previewImageWidth('right', phone), 'min(42%, 300px)')
    assert.equal(previewImageWidth('fullwidth', phone), 'min(100%, 300px)')
    // A landscape image beside text: 42% of the column, at most 400px tall.
    assert.equal(previewImageWidth('left', diagram), `min(42%, ${Math.round(400 / (689 / 818))}px)`)
    // Full width: at most 550px tall, and never wider than the 800px rendition.
    assert.equal(previewImageWidth('fullwidth', diagram), 'min(100%, 653px)')
    assert.equal(previewImageWidth('fullwidth', {width: 2000, height: 1000}), 'min(100%, 800px)')
    // A very tall capture stays at most 700px tall.
    assert.equal(previewImageWidth('left', {width: 1000, height: 5000}), 'min(42%, 140px)')
  })

  it('puts a right image against the right side, its caption under it, with its alt text and layout', () => {
    const html = preview({asset: file(PHONE), alt: 'BLE Scanner app', caption: 'Nearby devices', layout: 'right'})
    assert.match(html, /data-layout="right"/)
    assert.match(html, /<div style="display:flex;justify-content:flex-end"><figure /)
    assert.match(html, /<figure style="margin:0;width:min\(42%, 300px\);margin-left:24px">/)
    assert.match(html, /<img src="https:\/\/cdn.test\/image-ff31db8d[^"]*\?w=800" alt="BLE Scanner app" style="display:block;width:100%;height:auto;aspect-ratio:1284 \/ 2778"\/>/)
    assert.match(html, /Nearby devices/)
    assert.match(html, />Right</)
    assert.match(html, /BLE Scanner app/)
  })

  it('puts a left image against the left side and centers a full-width one', () => {
    const left = preview({asset: file(DIAGRAM), alt: 'Bluetooth stack', layout: 'left'})
    assert.match(left, /data-layout="left"/)
    assert.match(left, /<div style="display:flex;justify-content:flex-start"><figure /)
    assert.match(left, /<figure style="margin:0;width:min\(42%, 475px\);margin-right:24px">/)
    assert.match(left, />Left</)

    const full = preview({asset: file(WIDE), alt: 'Squid Games', layout: 'fullwidth'})
    assert.match(full, /data-layout="fullwidth"/)
    assert.match(full, /<div style="display:flex;justify-content:center"><figure /)
    assert.match(full, /<figure style="margin:0;width:min\(100%, 800px\)">/)
    assert.match(full, />Full width</)
  })

  it("sizes the image after the editor's crop", () => {
    // Half the width cropped off a 2000 × 1000 image leaves it square: 400px wide beside text.
    const html = preview({asset: file(WIDE), crop: {left: 0.25, right: 0.25, top: 0, bottom: 0}, layout: 'left'})
    assert.match(html, /width:min\(42%, 400px\)/)
    assert.match(html, /aspect-ratio:1000 \/ 1000/)
  })

  it("leaves inline image chips and blocks without a file to Sanity's own preview", () => {
    assert.equal(preview({asset: file(PHONE), layout: 'left'}, 'inline'), '<span>Sanity default</span>')
    assert.equal(preview({layout: 'left'}), '<span>Sanity default</span>')
  })

  it("shows Sanity's block menu, whether it comes as an element or a component", () => {
    const element = preview({asset: file(PHONE), layout: 'right'}, 'blockImage', createElement('button', null, 'Block menu'))
    assert.match(element, /<button>Block menu<\/button>/)
    const Menu = ({layout}: {layout: string}) => createElement('button', null, `Menu for ${layout}`)
    assert.match(preview({asset: file(PHONE), layout: 'right'}, 'blockImage', Menu), /<button>Menu for block<\/button>/)
  })

  it("is the image block's block component in the body editor", () => {
    assert.equal(imageBlock.components?.block, ImageBlockEditorBlock)
  })
})
