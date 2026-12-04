/**
 * The empty SEO fields and the SEO preview show what the site outputs. The Studio keeps its own
 * copy of the site's text and rules (lib/seo-defaults.ts), so these tests also check the copy
 * against the Next.js app's lib/seo-rules.ts.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import * as site from '../../lib/seo-rules'
import {
  absoluteUrl,
  assetDimensions,
  DEFAULT_IMAGE,
  DESCRIPTION_MAX_LENGTH,
  DOCUMENT_SECTIONS,
  documentPath,
  documentTitle,
  type ImageFieldValue,
  LOCALE,
  metaTagsHtml,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  seoChecks,
  seoDefaults,
  seoPreview,
  type SeoDocumentType,
  shareImageSource,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from '../lib/seo-defaults'

const TYPES: SeoDocumentType[] = ['homePage', 'blogPost', 'project', 'flexPage']
const imageUrl = (image: ImageFieldValue) => `https://cdn.example/${image.asset?._ref}.jpg`
const image = (ref: string, alt?: string): ImageFieldValue => ({
  _type: 'imageWithAlt',
  asset: {_ref: ref},
  ...(alt ? {alt} : {}),
})

describe('SEO defaults', () => {
  it("match the Next.js app's text, image, limits and rules", () => {
    assert.equal(SITE_URL, site.SITE_URL)
    assert.equal(SITE_NAME, site.SITE_NAME)
    assert.equal(SITE_DESCRIPTION, site.SITE_DESCRIPTION)
    assert.deepEqual(DEFAULT_IMAGE, site.DEFAULT_IMAGE)
    assert.equal(LOCALE, site.LOCALE)
    assert.equal(TITLE_MAX_LENGTH, site.TITLE_MAX_LENGTH)
    assert.equal(TITLE_MIN_LENGTH, site.TITLE_MIN_LENGTH)
    assert.equal(DESCRIPTION_MAX_LENGTH, site.DESCRIPTION_MAX_LENGTH)
    assert.deepEqual(DOCUMENT_SECTIONS, site.DOCUMENT_SECTIONS)
    for (const type of TYPES) {
      assert.equal(documentPath(type, 'a-slug'), site.documentPath(type, 'a-slug'), type)
      assert.equal(documentTitle(type, 'A title'), site.documentTitle(type, 'A title'), type)
    }
    for (const path of ['/', '/blog/a-slug'])
      assert.equal(absoluteUrl(path), site.absoluteUrl(path))
  })

  it('use the title and intro of a blog post or project', () => {
    for (const _type of ['blogPost', 'project']) {
      assert.deepEqual(seoDefaults({_type, title: 'A title', intro: 'An intro.'}), {
        title: 'A title',
        description: 'An intro.',
      })
      assert.deepEqual(seoDefaults({_type}), {title: undefined, description: undefined})
      assert.deepEqual(seoDefaults({_type, title: '  ', intro: ''}), {
        title: undefined,
        description: undefined,
      })
    }
  })

  it("use the site's default description on the home page, and the site name without a title", () => {
    assert.deepEqual(seoDefaults({_type: 'homePage', title: 'Home'}), {
      title: 'Home',
      description: SITE_DESCRIPTION,
    })
    assert.deepEqual(seoDefaults({_type: 'homePage'}), {
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    })
  })

  it("use a flex page's title and the site's default description", () => {
    assert.deepEqual(seoDefaults({_type: 'flexPage', title: 'Portfolio', intro: 'ignored'}), {
      title: 'Portfolio',
      description: SITE_DESCRIPTION,
    })
  })

  it('give nothing for other types or no document', () => {
    assert.deepEqual(seoDefaults({_type: 'person', title: 'Josh'}), {})
    assert.deepEqual(seoDefaults(undefined), {})
  })
})

describe('share image', () => {
  const seoImage = image('image-aaaa-1200x630-jpg')
  const hero = image('image-bbbb-1600x900-jpg')
  const content = image('image-cccc-800x600-png')
  const preview = image('image-dddd-640x480-png')

  it('is the SEO image first, then the page image the site picks', () => {
    assert.equal(
      shareImageSource({_type: 'blogPost', seo: {image: seoImage}, heroMedia: [hero]}),
      seoImage,
    )
    assert.equal(
      shareImageSource({_type: 'blogPost', heroMedia: [hero], contentImage: content}),
      hero,
    )
    assert.equal(
      shareImageSource({_type: 'blogPost', heroMedia: [{_type: 'youtube'}], contentImage: content}),
      content,
    )
    assert.equal(
      shareImageSource({_type: 'project', contentImage: content, previewImage: preview}),
      content,
    )
    assert.equal(shareImageSource({_type: 'project', previewImage: preview}), preview)
    assert.equal(shareImageSource({_type: 'homePage'}, hero), hero)
    assert.equal(shareImageSource({_type: 'flexPage', contentImage: content}), undefined)
    assert.equal(
      shareImageSource({_type: 'blogPost', contentImage: {_type: 'imageWithAlt'}}),
      undefined,
    )
  })

  it('reads the original size from the asset id', () => {
    assert.deepEqual(assetDimensions('image-cccc-800x600-png'), {width: 800, height: 600})
    assert.equal(assetDimensions('file-cccc-pdf'), undefined)
  })
})

describe('SEO preview', () => {
  it("shows a blog post's own values and its full title and URL", () => {
    const preview = seoPreview(
      {
        _type: 'blogPost',
        title: 'Interview Practice',
        intro: 'Practice for technical interviews.',
        slug: {current: 'interview-practice'},
        date: '2019-03-05',
        heroMedia: [image('image-bbbb-1600x900-jpg', 'A whiteboard')],
      },
      {imageUrl},
    )
    assert.equal(preview.url, 'https://cjoshmartin.com/blog/interview-practice')
    assert.equal(preview.title, "Interview Practice - Blog - Josh Martin's Website")
    assert.equal(preview.shareTitle, 'Interview Practice')
    assert.equal(preview.description, 'Practice for technical interviews.')
    assert.equal(preview.descriptionIsDefault, false)
    assert.equal(preview.ogType, 'article')
    assert.equal(preview.section, 'Blog')
    assert.equal(preview.publishedTime, '2019-03-05')
    assert.deepEqual(preview.image, {
      url: 'https://cdn.example/image-bbbb-1600x900-jpg.jpg',
      width: 1200,
      height: 630,
      alt: 'A whiteboard',
      isDefault: false,
      original: {width: 1600, height: 900},
    })
    assert.deepEqual(
      seoChecks(preview).map((check) => check.ok),
      [true, true, true],
    )
  })

  it('prefers the SEO fields, and marks unlisted pages noindex', () => {
    const preview = seoPreview(
      {
        _type: 'project',
        title: 'Long project title',
        intro: 'Intro.',
        slug: {current: 'p'},
        isUnlisted: true,
        seo: {title: 'Short', description: 'Own description.'},
      },
      {imageUrl},
    )
    assert.equal(preview.title, "Short - Projects - Josh Martin's Website")
    assert.equal(preview.description, 'Own description.')
    assert.equal(preview.noIndex, true)
    assert.match(metaTagsHtml(preview), /<meta name="robots" content="noindex, follow" \/>/)
  })

  it("flags the site's default image and description, long titles and missing alt text", () => {
    const flex = seoPreview(
      {_type: 'flexPage', title: 'Portfolio', slug: {current: 'portfolio'}},
      {imageUrl},
    )
    assert.equal(flex.url, 'https://cjoshmartin.com/flex/portfolio')
    assert.equal(flex.ogType, 'website')
    assert.equal(flex.image.isDefault, true)
    assert.equal(flex.descriptionIsDefault, true)
    const failed = seoChecks(flex)
      .filter((check) => !check.ok)
      .map((check) => check.text)
    assert.equal(failed.length, 2)
    assert.match(failed[0]!, /site's default, which other pages share/)
    assert.match(failed[1]!, /default image/)

    const long = seoPreview(
      {
        _type: 'blogPost',
        title: 'A title long enough that the full page title runs well past seventy characters',
        intro: 'x'.repeat(200),
        slug: {current: 'long'},
        contentImage: image('image-eeee-600x300-jpg'),
      },
      {imageUrl},
    )
    const longFailed = seoChecks(long)
      .filter((check) => !check.ok)
      .map((check) => check.text)
    assert.match(longFailed[0]!, /^The page title is 109 characters/)
    assert.match(longFailed[1]!, /^The description is 200 characters/)
    assert.match(longFailed[2]!, /^The image is 600x300/)
    assert.match(longFailed[3]!, /no alternative text/)
  })

  it("the home page shares the author's photo and has the site's description without a warning", () => {
    const home = seoPreview(
      {_type: 'homePage', title: 'Home'},
      {imageUrl, authorImage: image('image-ffff-937x1280-jpg', 'Josh')},
    )
    assert.equal(home.url, 'https://cjoshmartin.com')
    assert.equal(home.title, "Home - Josh Martin's Website")
    assert.equal(home.description, SITE_DESCRIPTION)
    assert.equal(home.descriptionIsDefault, false)
    assert.equal(home.image.alt, 'Josh')
  })

  it('writes the tags the site outputs, escaped', () => {
    const html = metaTagsHtml(
      seoPreview(
        {_type: 'blogPost', title: 'Tom & "Jerry"', intro: '<b>', slug: {current: 's'}},
        {imageUrl},
      ),
    )
    assert.match(html, /<title>Tom &amp; &quot;Jerry&quot; - Blog - Josh Martin's Website<\/title>/)
    assert.match(html, /<meta name="description" content="&lt;b&gt;" \/>/)
    assert.match(html, /<link rel="canonical" href="https:\/\/cjoshmartin.com\/blog\/s" \/>/)
    for (const property of [
      'og:title',
      'og:type',
      'og:image',
      'og:url',
      'og:image:alt',
      'og:locale',
    ]) {
      assert.match(html, new RegExp(`property="${property}"`), property)
    }
    assert.match(html, /<meta property="og:title" content="Tom &amp; &quot;Jerry&quot;" \/>/)
    assert.match(html, /<meta property="og:image:alt" content="Code on a laptop screen" \/>/)
    assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/)
  })
})
