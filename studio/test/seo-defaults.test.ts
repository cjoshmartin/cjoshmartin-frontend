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
  MIN_PREVIEW_IMAGE_SHARE,
  type OtherPage,
  otherPage,
  pageTitle,
  previewImageShare,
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
import {otherPages} from '../schemaTypes/shared/seo-validation'
import {looksLikeFileName} from '../schemaTypes/shared/validation'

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
  const preview = image('image-dddd-640x480-png')

  it('is the SEO image first, then the page image the site picks', () => {
    assert.equal(
      shareImageSource({_type: 'blogPost', seo: {image: seoImage}, heroMedia: [hero]}),
      seoImage,
    )
    assert.equal(shareImageSource({_type: 'blogPost', heroMedia: [hero]}), hero)
    // A blog post's preview image is never shared: the site uses the first hero image.
    assert.equal(
      shareImageSource({_type: 'blogPost', heroMedia: [{_type: 'youtube'}], previewImage: preview}),
      undefined,
    )
    // A project shares its preview image, not its hero image.
    assert.equal(
      shareImageSource({_type: 'project', heroMedia: [hero], previewImage: preview}),
      preview,
    )
    assert.equal(shareImageSource({_type: 'project', heroMedia: [hero]}), undefined)
    assert.equal(
      shareImageSource({_type: 'project', seo: {image: seoImage}, previewImage: preview}),
      seoImage,
    )
    assert.equal(shareImageSource({_type: 'homePage'}, hero), hero)
    assert.equal(shareImageSource({_type: 'flexPage', previewImage: preview}), undefined)
    assert.equal(
      shareImageSource({_type: 'project', previewImage: {_type: 'imageWithAlt'}}),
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
      origin: 'page',
      original: {width: 1600, height: 900},
      cropped: {width: 1600, height: 900},
      hasHotspot: false,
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
        heroMedia: [image('image-eeee-600x300-jpg')],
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
    assert.equal(ascii.image?.origin, 'seo')
    // A noindex page may use the site's default image without a warning.
    const screen = staticPagePreview('screenPage', {title: 'Screen saver'}, options)
    assert.equal(screen.image?.origin, 'default')
    assert.ok(!seoChecks(screen).some((check) => /default image/.test(check.text)))
    // A noindex page's shared description is not flagged.
    assert.equal(
      seoChecks(ascii).some((check) => /site's default, which other pages share/.test(check.text)),
      false,
    )
  })
})

/** The checks that fail, as [field, text]. */
function failed(checks: ReturnType<typeof seoChecks>): [string | undefined, string][] {
  return checks.filter((check) => !check.ok).map((check) => [check.field, check.text])
}

describe('best-practice warnings', () => {
  const post = (title: string, intro: string, extra: Record<string, unknown> = {}) =>
    seoPreview(
      {
        _type: 'blogPost',
        title,
        intro,
        slug: {current: 's'},
        heroMedia: [image('image-bbbb-1600x900-jpg', 'A whiteboard')],
        ...extra,
      },
      options,
    )

  it('name the SEO field that fixes each check, and none for the favicon', () => {
    const preview = seoPreview(
      {_type: 'blogPost', title: 'x'.repeat(80), intro: 'y'.repeat(200), slug: {current: 's'}},
      {site: {...SITE, defaultImage: undefined}, imageUrl},
    )
    assert.deepEqual(
      failed(seoChecks(preview)).map(([field]) => field),
      ['title', 'description', 'image', undefined],
    )
  })

  it('flag a title that repeats the site name, which the site adds after it', () => {
    const preview = post(`Interview Practice - ${SITE_NAME}`, 'Practice for technical interviews.')
    const titleWarnings = failed(seoChecks(preview)).filter(([field]) => field === 'title')
    assert.equal(titleWarnings.length, 2)
    assert.match(titleWarnings[1]![1], /contains the site name.*names it twice/)
    // The home page titled with the site name alone is not.
    const home = seoPreview({_type: 'homePage', title: 'Home'}, options)
    assert.ok(!seoChecks(home).some((check) => /contains the site name/.test(check.text)))
  })

  it('compare the title and description with the other published, indexed pages', () => {
    const others: OtherPage[] = [
      {id: 'blogPost-1', label: 'blog post "Interview Practice"', title: "Interview Practice - Blog - Josh Martin's Website", description: 'Practice for technical interviews.'},
      {id: 'blogPost-2', label: 'blog post "Other"', title: "Other - Blog - Josh Martin's Website", description: '  practice for   TECHNICAL interviews. '},
    ]
    const warnings = failed(seoChecks(post('Interview Practice', 'Practice for technical interviews.'), others))
    assert.deepEqual(
      warnings.map(([field]) => field),
      ['title', 'description'],
    )
    assert.match(warnings[0]![1], /^Blog post "Interview Practice" has the same page title\./)
    assert.match(
      warnings[1]![1],
      /^Blog post "Interview Practice" and blog post "Other" have the same description\./,
    )
    // Without the other pages (not loaded yet), or on a noindex page, nothing is compared.
    assert.deepEqual(failed(seoChecks(post('Interview Practice', 'Practice for technical interviews.'))), [])
    const unlisted = post('Interview Practice', 'Practice for technical interviews.', {isUnlisted: true})
    assert.deepEqual(failed(seoChecks(unlisted, others)), [])
  })

  it("leave out unlisted pages and the site's default description from the comparison", () => {
    const flex = {_id: 'flexPage-1', _type: 'flexPage' as const, title: 'Portfolio', slug: {current: 'portfolio'}}
    assert.deepEqual(otherPage(flex, SITE), {
      id: 'flexPage-1',
      label: 'flex page "Portfolio"',
      title: "Portfolio - Josh Martin's Website",
      description: undefined,
    })
    assert.equal(otherPage({...flex, _type: 'blogPost', isUnlisted: true}, SITE), undefined)
    assert.equal(otherPage({_id: 'homePage', _type: 'homePage', title: 'Home'}, SITE)?.label, 'the home page')
    // The page being edited is not compared with itself.
    assert.deepEqual(
      otherPages([flex, {...flex, _id: 'flexPage-2'}], 'flexPage-1', SITE).map((page) => page.id),
      ['flexPage-2'],
    )
    // The home page has the site description by design, and the flex pages that share it get
    // their own warning: the home page is not told it has their description.
    const home = seoPreview({_type: 'homePage', title: 'Home', seo: {title: 'Home page'}}, options)
    const homeOthers = otherPages([flex], 'homePage', SITE)
    assert.ok(!seoChecks(home, homeOthers).some((check) => /same description/.test(check.text)))
  })

  it('flag an image of which a 1200x630 preview shows little, unless it has a hotspot', () => {
    assert.equal(Math.round(previewImageShare({width: 1200, height: 630}) * 100), 100)
    assert.equal(Math.round(previewImageShare({width: 1000, height: 1000}) * 100), 53)
    assert.equal(Math.round(previewImageShare({width: 937, height: 1280}) * 100), 38)
    assert.ok(previewImageShare({width: 4000, height: 3000}) > MIN_PREVIEW_IMAGE_SHARE)

    const photo = image('image-ffff-937x1280-jpg', 'Josh Martin')
    const home = seoPreview({_type: 'homePage', title: 'Home'}, {...options, authorImage: photo})
    const warning = failed(seoChecks(home)).find(([, text]) => /hotspot/.test(text))
    assert.equal(warning?.[0], 'image')
    assert.match(warning![1], /show only 38% of this 937x1280 image/)
    assert.match(warning![1], /It is the author's photo: change it in their Person document/)

    const withHotspot = {...photo, hotspot: {x: 0.5, y: 0.3, width: 0.5, height: 0.4}}
    const chosen = seoPreview({_type: 'homePage', title: 'Home'}, {...options, authorImage: withHotspot})
    assert.ok(!seoChecks(chosen).some((check) => /hotspot/.test(check.text)))

    // A crop to a wide part is what the preview shows.
    const cropped = {...photo, crop: {top: 0.3, bottom: 0.3, left: 0, right: 0}}
    const wide = seoPreview({_type: 'homePage', title: 'Home'}, {...options, authorImage: cropped})
    assert.deepEqual(wide.image?.cropped, {width: 937, height: 512})
    assert.ok(!seoChecks(wide).some((check) => /hotspot/.test(check.text)))
  })

  it('flag alternative text that is a file name', () => {
    const named = post('Interview Practice', 'Practice for technical interviews.', {
      heroMedia: [image('image-bbbb-1600x900-jpg', 'simon-hero')],
    })
    assert.deepEqual(failed(seoChecks(named)), [
      [
        'image',
        'The image\'s alternative text, "simon-hero", looks like a file name. Describe what the image shows. It is the page\'s own image: change it where it is set, or add an SEO image.',
      ],
    ])
  })
})

describe('alternative text that looks like a file name', () => {
  it('is caught in the shapes cameras, screenshots and uploads give it', () => {
    for (const alt of [
      '000078110010 Large',
      'simon-hero',
      'my_photo_2',
      'IMG_1234',
      'DSC01234',
      'PXL_20240101_123456789',
      'Screenshot 2024-01-05 at 10.00.00',
      'hero.JPG',
      'diagram.png',
      'Screen_Shot_2022-05-10_at_6.46.27_AM.width-800',
      '614kZSQiNgL._AC_UF894,1000_QL80_',
      'Chicago react native (1)',
      'badge1',
      'Squid_Game_promotional_poster',
    ]) {
      assert.equal(looksLikeFileName(alt), true, alt)
    }
  })

  it('leaves descriptions alone', () => {
    for (const alt of [
      'Josh Martin',
      'A whiteboard with a binary tree',
      'Code on a laptop screen',
      'The Squid Game nerf gun, 3D printed in pink',
      'Arduino',
      'Front and back of the 2024 badge',
      'Node.js',
      'R2D2',
      'Screenshot of Youtube robot.txt file',
      'gun',
      '',
    ]) {
      assert.equal(looksLikeFileName(alt), false, alt)
    }
  })
})
