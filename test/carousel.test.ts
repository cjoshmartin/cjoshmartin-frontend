/**
 * CAROUSEL (docs/carousel-spec.md): image carousels in blog post and project bodies. The layout
 * rules (carouselLayout.ts) and the markup RichText renders on the server. Scrolling, swiping and
 * the enlarged view run in the browser, which these tests can't reach: the PR checks them there.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Before RichText: sanity/env.ts (through sanity/lib/image) needs the public Sanity settings.
import './support/sanityEnv.ts'

import { carouselImages, RichText } from '../components/design-system/content/RichText.tsx'
import {
  carouselControlsHiddenClass,
  carouselFrameAspect,
  carouselFrameMaxHeight,
  carouselPerView,
  carouselPosition,
  carouselSlideClass,
} from '../components/design-system/media/carouselLayout.ts'

type Body = Parameters<typeof RichText>[0]['value']

const PHONE = 'image-aaaa1111-1080x2340-png'
const PHOTO = 'image-bbbb2222-1600x1200-jpg'
const WIDE = 'image-cccc3333-2000x1000-jpg'

let keys = 0
const slide = (ref: string | null, alt = 'A photo', caption?: string) => ({
  _type: 'carouselImage' as const,
  _key: `s${++keys}`,
  ...(ref ? { asset: { _ref: ref, _type: 'reference' as const } } : {}),
  alt,
  ...(caption ? { caption } : {}),
})
const carousel = (...images: ReturnType<typeof slide>[]) => ({ _type: 'carousel' as const, _key: `c${++keys}`, images })
const render = (body: unknown[]) => renderToStaticMarkup(createElement(RichText, { value: body as Body }))

describe('carousel layout', () => {
  it('shows up to 3 images from 900px, up to 2 from 600px, 1 on phones, never more than it has', () => {
    assert.equal(carouselPerView(1136, 5), 3)
    assert.equal(carouselPerView(900, 5), 3)
    assert.equal(carouselPerView(836, 5), 2)
    assert.equal(carouselPerView(600, 5), 2)
    assert.equal(carouselPerView(599, 5), 1)
    assert.equal(carouselPerView(326, 5), 1)
    assert.equal(carouselPerView(1136, 2), 2, 'two images share the row')
    assert.equal(carouselPerView(1136, 1), 1)
  })

  it('writes the same rule as container-query classes, so the server renders it', () => {
    assert.equal(carouselSlideClass(5), 'basis-full @min-[600px]:basis-1/2 @min-[900px]:basis-1/3')
    assert.equal(carouselSlideClass(3), 'basis-full @min-[600px]:basis-1/2 @min-[900px]:basis-1/3')
    assert.equal(carouselSlideClass(2), 'basis-full @min-[600px]:basis-1/2')
    assert.equal(carouselSlideClass(1), 'basis-full')
  })

  it('hides the arrows and counter where every image fits', () => {
    assert.equal(carouselControlsHiddenClass(1), 'hidden')
    assert.equal(carouselControlsHiddenClass(2), '@min-[600px]:hidden')
    assert.equal(carouselControlsHiddenClass(3), '@min-[900px]:hidden')
    assert.equal(carouselControlsHiddenClass(5), '')
  })

  it('sizes every frame like the tallest image, at most 700px with a portrait image and 550px without', () => {
    assert.equal(carouselFrameAspect([0.75, 2340 / 1080, 0.5]), 2340 / 1080)
    assert.equal(carouselFrameAspect([]), 0.75)
    assert.equal(carouselFrameMaxHeight([0.75, 2340 / 1080]), 700)
    assert.equal(carouselFrameMaxHeight([0.75, 0.5]), 550)
  })

  it('counts the images in view: "2 / 5" for one, "1–3 / 5" for several', () => {
    assert.equal(carouselPosition([], 5), '1 / 5')
    assert.equal(carouselPosition([1], 5), '2 / 5')
    assert.equal(carouselPosition([2, 0, 1], 5), '1–3 / 5')
  })
})

describe('RichText carousel', () => {
  it('renders each image whole in a slide with its alt text and caption, labelled N of M', () => {
    const html = render([carousel(slide(PHONE, 'Login screen', 'The login screen'), slide(PHOTO, 'The badge'), slide(WIDE, 'Desk'))])
    assert.match(html, /role="region"[^>]*aria-roledescription="carousel"|aria-roledescription="carousel"[^>]*role="region"/)
    assert.match(html, /aria-label="Image carousel"/)
    assert.equal(html.match(/aria-roledescription="slide"/g)?.length, 3)
    for (const n of [1, 2, 3]) assert.match(html, new RegExp(`aria-label="${n} of 3"`))
    assert.match(html, /alt="Login screen"/)
    assert.match(html, /alt="The badge"/)
    assert.match(html, /<figcaption[^>]*>The login screen<\/figcaption>/)
    assert.match(html, /object-fit:contain/)
    // Three images: a third of the row from 900px.
    assert.equal(html.match(/@min-\[900px\]:basis-1\/3/g)?.length, 3)
    // A portrait image: frames up to 700px tall, at its aspect ratio.
    assert.match(html, /aspect-ratio:1 \/ 2\.16[0-9]*;max-height:700px/)
  })

  it('lines the first image up with the text column', () => {
    // Each slide's gap is padding on its left, which the track's negative margin takes back. The
    // margin has to be !important: the site's reset (`* { margin: 0 }` in app/globals.css) is
    // outside any layer and would otherwise win over Tailwind's margin utilities.
    const html = render([carousel(slide(PHOTO), slide(WIDE))])
    assert.match(html, /data-slot="carousel-content"><div class="[^"]*-ml-4!/)
    assert.equal(html.match(/data-slot="carousel-item"[^>]*class="[^"]*\bpl-4\b/g)?.length, 2)
  })

  it('opens each image enlarged from a button', () => {
    const html = render([carousel(slide(PHOTO), slide(WIDE))])
    assert.equal(html.match(/<button[^>]*aria-haspopup="dialog"/g)?.length, 2)
    assert.match(html, /cursor-zoom-in/)
  })

  it('shows two images half the row each, without arrows from 600px; landscape frames up to 550px', () => {
    const html = render([carousel(slide(PHOTO), slide(WIDE))])
    assert.equal(html.match(/basis-full @min-\[600px\]:basis-1\/2"/g)?.length, 2)
    assert.match(html, /@min-\[600px\]:hidden/)
    assert.match(html, /Previous slide/)
    assert.match(html, /max-height:550px/)
  })

  it('serves the strip at 800px and the enlarged view at up to 2400px', () => {
    const [item] = carouselImages(carousel(slide(PHOTO), slide(WIDE)) as Parameters<typeof carouselImages>[0])
    assert.match(item!.src, /[?&]w=800\b/)
    assert.match(item!.largeSrc, /[?&]w=1600\b/, 'never upscaled past the 1600px original')
    assert.equal(item!.largeWidth, 1600)
    assert.deepEqual([item!.width, item!.height], [800, 600])
  })

  it('leaves out images without a file, and renders nothing when none is left', () => {
    const errors: unknown[] = []
    const original = console.error
    console.error = (...args: unknown[]) => errors.push(args)
    try {
      const html = render([carousel(slide(PHOTO, 'Kept'), slide(null, 'Missing'))])
      assert.match(html, /alt="Kept"/)
      assert.doesNotMatch(html, /alt="Missing"/)
      assert.equal(render([carousel(slide(null))]), '<div></div>')
    } finally {
      console.error = original
    }
    assert.equal(errors.length, 2)
  })
})
