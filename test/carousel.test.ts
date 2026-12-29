/**
 * CAROUSEL (docs/carousel-spec.md): image carousels in blog post and project bodies. The layout
 * rules (carouselLayout.ts) and the markup RichText renders on the server. Scrolling, swiping and
 * the enlarged view run in the browser, which these tests can't reach: the PR checks them there.
 * CAROUSELVIDEO: videos in a carousel, and the body query that returns only their converted MP4.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { evaluate, parse } from 'groq-js'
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
import { BLOG_POST_QUERY } from '../sanity/lib/queries.ts'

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
const clip = (url: string | null, caption?: string) => ({
  _type: 'carouselVideo' as const,
  _key: `v${++keys}`,
  url,
  caption: caption ?? null,
})
const carousel = (...images: Array<ReturnType<typeof slide> | ReturnType<typeof clip>>) => ({
  _type: 'carousel' as const,
  _key: `c${++keys}`,
  images,
})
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
    assert.ok(item && item.kind !== 'video')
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

const MP4 = 'https://cdn.sanity.io/files/proj/staging/abc123.mp4'

describe('RichText carousel videos (CAROUSELVIDEO)', () => {
  it('plays a converted video in a slide: muted, looping, inline, with its caption', () => {
    const html = render([carousel(slide(PHOTO, 'The badge'), clip(MP4, 'Unlocking the door'))])
    assert.equal(html.match(/aria-roledescription="slide"/g)?.length, 2)
    const video = html.match(/<video[^>]*>/)?.[0] ?? ''
    assert.match(video, new RegExp(`src="${MP4.replace(/[.]/g, '\\.')}"`))
    for (const attr of ['muted=""', 'loop=""', 'playsInline=""', 'preload="metadata"', 'aria-hidden="true"']) {
      assert.ok(video.includes(attr), `video has ${attr}`)
    }
    assert.doesNotMatch(video, /autoplay/i, 'plays only once in view, never on load')
    assert.match(html, /<figcaption[^>]*>Unlocking the door<\/figcaption>/)
    // The slide's button is named by the caption, and still opens the enlarged view.
    assert.match(html, /Unlocking the door, enlarge/)
    assert.equal(html.match(/<button[^>]*aria-haspopup="dialog"/g)?.length, 2)
  })

  it('names a video without a caption by its place', () => {
    const html = render([carousel(slide(PHOTO), clip(MP4))])
    assert.match(html, /Video 2 of 2, enlarge/)
  })

  it('maps a converted video to a video item, and leaves out one still converting', () => {
    const warnings: unknown[] = []
    const original = console.warn
    console.warn = (...args: unknown[]) => warnings.push(args)
    try {
      const items = carouselImages(
        carousel(slide(PHOTO), clip(MP4, 'Ready'), clip(null, 'Converting')) as Parameters<typeof carouselImages>[0],
      )
      assert.deepEqual(
        items.map((item) => item.kind ?? 'image'),
        ['image', 'video'],
      )
      assert.deepEqual(items[1], { kind: 'video', key: items[1]!.key, src: MP4, caption: 'Ready' })
      const html = render([carousel(slide(PHOTO, 'Kept'), clip(null, 'Converting'))])
      assert.match(html, /alt="Kept"/)
      assert.doesNotMatch(html, /Converting/)
      assert.doesNotMatch(html, /<video/)
    } finally {
      console.warn = original
    }
    assert.equal(warnings.length, 2)
  })
})

describe('the body query for carousel videos (CAROUSELVIDEO)', () => {
  const run = async (dataset: object[]) => {
    const params = { slug: 'post' }
    const value = await evaluate(parse(BLOG_POST_QUERY, { params }), { dataset, params })
    return (await value.get()) as { body: Array<{ images: Array<Record<string, unknown>> }> }
  }
  const asset = (id: string, mimeType: string) => ({ _id: id, _type: 'sanity.fileAsset', mimeType, url: `https://cdn/${id}.mp4` })
  const ref = (id: string) => ({ _type: 'file', asset: { _type: 'reference', _ref: id } })
  const video = (key: string, fileId: string, conversion: Record<string, unknown>) => ({
    _type: 'carouselVideo',
    _key: key,
    caption: `Clip ${key}`,
    file: ref(fileId),
    original: ref('file-original'),
    conversion,
  })

  it('returns the converted MP4 of a ready video, and no URL while it converts; never the original', async () => {
    const post = await run([
      asset('file-mp4', 'video/mp4'),
      asset('file-original', 'video/quicktime'),
      {
        _id: 'blogPost-1',
        _type: 'blogPost',
        slug: { _type: 'slug', current: 'post' },
        body: [
          {
            _type: 'carousel',
            _key: 'c',
            images: [
              { _type: 'carouselImage', _key: 'i', alt: 'A photo', asset: { _type: 'reference', _ref: 'image-a-10x10-png' } },
              video('ready', 'file-mp4', { status: 'ready', outputAssetId: 'file-mp4' }),
              video('waiting', 'file-original', { status: 'processing' }),
            ],
          },
        ],
      },
    ])
    const [image, ready, waiting] = post.body[0]!.images
    assert.equal(image!.alt, 'A photo')
    assert.deepEqual(ready, { _type: 'carouselVideo', _key: 'ready', caption: 'Clip ready', url: 'https://cdn/file-mp4.mp4' })
    assert.deepEqual(waiting, { _type: 'carouselVideo', _key: 'waiting', caption: 'Clip waiting', url: null })
  })
})
