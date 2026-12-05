/**
 * The empty SEO fields and the SEO preview show what the site outputs. The site's text (name,
 * description, default image, section names) comes from the Site settings document, which both
 * read; the rules that use it are repeated in the Studio (lib/seo-defaults.ts), so these tests
 * also check the copy against the Next.js app's lib/seo-rules.ts.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import * as site from '../../lib/seo-rules.ts'
import * as siteImage from '../../sanity/lib/imageDimensions.ts'
import {
  absoluteUrl,
  assetDimensions,
  cropRect,
  DESCRIPTION_MAX_LENGTH,
  documentPath,
  documentSection,
  documentTitle,
  FAVICON_LARGEST_SIZE,
  type ImageFieldValue,
  isStaticPage,
  LOCALE,
  metaTagsHtml,
  pageTitle,
  SITE_URL,
  seoChecks,
  seoDefaults,
  seoPreview,
  type SeoDocumentType,
  shareImageSource,
  siteFavicon,
  siteSeo,
  STATIC_PAGES,
  staticPagePreview,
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

const SITE_NAME = "Josh Martin's Website"
const SITE_DESCRIPTION = 'The work of Josh Martin, a freelance programmer.'
/** Site settings as stored, and the site-wide values read from it. */
const SETTINGS = {
  siteName: SITE_NAME,
  siteDescription: SITE_DESCRIPTION,
  defaultImage: image('image-9999-1200x630-jpg', 'Code on a laptop screen'),
  blogSection: 'Blog',
  projectsSection: 'Projects',
}
const SITE = siteSeo(SETTINGS)
const FAVICON_URL = 'https://cdn.example/favicon.png'
const options = {site: SITE, imageUrl, faviconUrl: FAVICON_URL}

describe('SEO defaults', () => {
  it("match the Next.js app's limits and rules", () => {
    assert.equal(SITE_URL, site.SITE_URL)
    assert.equal(LOCALE, site.LOCALE)
    assert.equal(TITLE_MAX_LENGTH, site.TITLE_MAX_LENGTH)
    assert.equal(TITLE_MIN_LENGTH, site.TITLE_MIN_LENGTH)
    assert.equal(DESCRIPTION_MAX_LENGTH, site.DESCRIPTION_MAX_LENGTH)
    assert.deepEqual(STATIC_PAGES, site.STATIC_PAGES)
    const appSite = {...SITE, defaultImage: undefined}
    for (const type of TYPES) {
      assert.equal(documentPath(type, 'a-slug'), site.documentPath(type, 'a-slug'), type)
      assert.equal(documentSection(SITE, type), site.documentSection(appSite, type), type)
      assert.equal(
        documentTitle(SITE, type, 'A title'),
        site.documentTitle(appSite, type, 'A title'),
        type,
      )
    }
    assert.equal(pageTitle(SITE, 'Blog'), site.pageTitle(appSite, 'Blog'))
    assert.equal(pageTitle(SITE, SITE_NAME), site.pageTitle(appSite, SITE_NAME))
    // The home page without an SEO title: the site's homePageTitle, and its <title> unrepeated.
    const home = seoPreview({_type: 'homePage', title: 'Home'}, options)
    assert.equal(home.shareTitle, site.homePageTitle(appSite, undefined))
    assert.equal(
      home.title,
      site.documentTitle(appSite, 'homePage', site.homePageTitle(appSite, undefined)),
    )
    for (const path of ['/', '/blog/a-slug'])
      assert.equal(absoluteUrl(path), site.absoluteUrl(path))
  })

  it('read the site-wide values from Site settings, trimmed', () => {
    assert.deepEqual(SITE, {
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      defaultImage: SETTINGS.defaultImage,
      sections: {blogPost: 'Blog', project: 'Projects'},
    })
    assert.deepEqual(siteSeo({siteName: '  A site ', defaultImage: {_type: 'imageWithAlt'}}), {
      name: 'A site',
      description: '',
      defaultImage: undefined,
      sections: {blogPost: '', project: ''},
    })
    assert.deepEqual(siteSeo(null).name, '')
    assert.equal(isStaticPage('blogPage'), true)
    assert.equal(isStaticPage('siteName'), false)
    assert.equal(isStaticPage('toString'), false)
  })

  it('use the title and intro of a blog post or project', () => {
    for (const _type of ['blogPost', 'project']) {
      assert.deepEqual(seoDefaults({_type, title: 'A title', intro: 'An intro.'}, SITE), {
        title: 'A title',
        description: 'An intro.',
      })
      assert.deepEqual(seoDefaults({_type}, SITE), {title: undefined, description: undefined})
      assert.deepEqual(seoDefaults({_type, title: '  ', intro: ''}, SITE), {
        title: undefined,
        description: undefined,
      })
    }
  })

  it("use the site name and the site's default description on the home page, not its title", () => {
    assert.deepEqual(seoDefaults({_type: 'homePage', title: 'Home'}, SITE), {
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    })
    assert.deepEqual(seoDefaults({_type: 'homePage'}, SITE), {
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    })
  })

  it("use a flex page's title and the site's default description", () => {
    assert.deepEqual(seoDefaults({_type: 'flexPage', title: 'Portfolio', intro: 'ignored'}, SITE), {
      title: 'Portfolio',
      description: SITE_DESCRIPTION,
    })
  })

  it('use the site description for a page in Site settings, which needs its own title', () => {
    assert.deepEqual(seoDefaults({_type: 'siteSettings'}, SITE, 'blogPage'), {
      description: SITE_DESCRIPTION,
    })
  })

  it('give nothing for other types or no document', () => {
    assert.deepEqual(seoDefaults({_type: 'person', title: 'Josh'}, SITE), {})
    assert.deepEqual(seoDefaults(undefined, SITE), {})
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
      options,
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
      [true, true, true, true],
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
      options,
    )
    assert.equal(preview.title, "Short - Projects - Josh Martin's Website")
    assert.equal(preview.description, 'Own description.')
    assert.equal(preview.noIndex, true)
    assert.match(metaTagsHtml(preview), /<meta name="robots" content="noindex, follow" \/>/)
  })

  it("flags the site's default image and description, long titles and missing alt text", () => {
    const flex = seoPreview(
      {_type: 'flexPage', title: 'Portfolio', slug: {current: 'portfolio'}},
      options,
    )
    assert.equal(flex.url, 'https://cjoshmartin.com/flex/portfolio')
    assert.equal(flex.ogType, 'website')
    assert.equal(flex.image?.isDefault, true)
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
      options,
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
      {...options, authorImage: image('image-ffff-937x1280-jpg', 'Josh')},
    )
    assert.equal(home.url, 'https://cjoshmartin.com')
    assert.equal(home.title, "Josh Martin's Website")
    assert.equal(home.shareTitle, "Josh Martin's Website")
    const titled = seoPreview(
      {_type: 'homePage', title: 'Home', seo: {title: 'Freelance programmer'}},
      options,
    )
    assert.equal(titled.title, "Freelance programmer - Josh Martin's Website")
    assert.equal(titled.shareTitle, 'Freelance programmer')
    assert.equal(home.description, SITE_DESCRIPTION)
    assert.equal(home.descriptionIsDefault, false)
    assert.equal(home.image?.alt, 'Josh')
  })

  it('writes the tags the site outputs, escaped', () => {
    const html = metaTagsHtml(
      seoPreview(
        {_type: 'blogPost', title: 'Tom & "Jerry"', intro: '<b>', slug: {current: 's'}},
        options,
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
    assert.match(html, /<meta property="og:site_name" content="Josh Martin's Website" \/>/)
    assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/)
  })

  it('without any image, says so and uses a summary card', () => {
    const preview = seoPreview(
      {_type: 'flexPage', title: 'Portfolio', slug: {current: 'portfolio'}},
      {site: {...SITE, defaultImage: undefined}, imageUrl},
    )
    assert.equal(preview.image, undefined)
    assert.ok(seoChecks(preview).some((check) => !check.ok && /^No image/.test(check.text)))
    const html = metaTagsHtml(preview)
    assert.doesNotMatch(html, /og:image/)
    assert.match(html, /<meta name="twitter:card" content="summary" \/>/)
  })
})

describe('favicon', () => {
  it("matches the Next.js app's largest favicon size", () => {
    assert.equal(FAVICON_LARGEST_SIZE, Math.max(...site.FAVICON_SIZES))
  })

  it('is cropped as the Next.js app crops it, so the preview pads the same picture', () => {
    const ref = 'image-ffff-205x256-png'
    const crops = [
      undefined,
      {top: 0.1, bottom: 0.05, left: 0.2, right: 0},
      {left: 0.333, right: 0.111},
    ]
    for (const crop of crops) {
      assert.deepEqual(
        cropRect({_type: 'image', asset: {_ref: ref}, ...(crop ? {crop} : {})}),
        siteImage.cropRect(ref, crop),
        JSON.stringify(crop),
      )
    }
    assert.equal(cropRect({_type: 'image', asset: {_ref: 'not-an-image'}}), undefined)
  })

  it('is read from Site settings only when it has an image', () => {
    const favicon = {_type: 'image', asset: {_ref: 'image-ffff-205x256-png'}}
    assert.deepEqual(siteFavicon({favicon}), favicon)
    assert.equal(siteFavicon({favicon: {_type: 'image'}}), undefined)
    assert.equal(siteFavicon(null), undefined)
  })

  it('shows in the Google preview, and a missing favicon fails a check', () => {
    const blog = staticPagePreview('blogPage', {title: 'Blog posts'}, options)
    assert.equal(blog.favicon, FAVICON_URL)
    assert.ok(seoChecks(blog).some((check) => check.ok && /favicon/.test(check.text)))
    const post = seoPreview({_type: 'blogPost', title: 'A post'}, {site: SITE, imageUrl})
    assert.equal(post.favicon, undefined)
    assert.ok(seoChecks(post).some((check) => !check.ok && /no favicon/.test(check.text)))
  })
})

describe('pages in Site settings', () => {
  it('have the URL, title and robots the site gives them', () => {
    const blog = staticPagePreview('blogPage', {title: 'Blog', description: 'Posts.'}, options)
    assert.equal(blog.url, 'https://cjoshmartin.com/blog')
    assert.equal(blog.title, "Blog - Josh Martin's Website")
    assert.equal(blog.shareTitle, 'Blog')
    assert.equal(blog.description, 'Posts.')
    assert.equal(blog.ogType, 'website')
    assert.equal(blog.noIndex, false)
    assert.equal(blog.image?.isDefault, true)

    const client = staticPagePreview('clientProjectsPage', {title: 'Client Projects'}, options)
    assert.equal(client.url, 'https://cjoshmartin.com/projects')
    assert.equal(client.description, SITE_DESCRIPTION)
    assert.equal(client.descriptionIsDefault, true)

    const ascii = staticPagePreview(
      'asciiPage',
      {title: 'ASCII Art', image: image('image-1111-1200x630-png', 'Art')},
      options,
    )
    assert.equal(ascii.noIndex, true)
    assert.equal(ascii.image?.isDefault, false)
    assert.equal(ascii.image?.alt, 'Art')
    // A noindex page's shared description is not flagged.
    assert.equal(
      seoChecks(ascii).some((check) => /site's default, which other pages share/.test(check.text)),
      false,
    )
  })
})
