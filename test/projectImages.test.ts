/**
 * Which image a project uses where, after REP-240 removed Content image: the listing thumbnail is
 * the preview image, then the first hero image; the page header is the first hero media item, then
 * the preview image; the share image is the SEO image, then the preview image (a blog post: the SEO
 * image, then the first hero image). Nothing here reads Sanity.
 */
import './support/sanityEnv.ts'

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import HeaderGenerator from '../app/components/HeaderGenerator.tsx'
import { toProjectListingData } from '../app/projects/__components/projectListing.ts'
import type { HeroMediaValue, ImageWithAltValue, ProjectListItem } from '../sanity/lib/types.ts'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** An imageWithAlt whose CDN URL contains `name`. */
const image = (name: string, key?: string) =>
  ({
    _type: 'imageWithAlt',
    ...(key ? { _key: key } : {}),
    asset: { _type: 'reference', _ref: `image-${name}-800x600-jpg` },
    alt: name,
  }) as unknown as ImageWithAltValue

const listItem = (fields: Partial<ProjectListItem>) =>
  ({
    _id: 'project-1',
    title: 'A project',
    slug: 'a-project',
    hasBody: true,
    readingText: '',
    codeTexts: [],
    ...fields,
  }) as unknown as ProjectListItem

describe('the /projects thumbnail', () => {
  it('is the preview image, before the hero images', () => {
    const data = toProjectListingData(listItem({ previewImage: image('preview'), heroImages: [image('hero', 'h')] } as Partial<ProjectListItem>))
    assert.match(data.thumbnail ?? '', /preview-800x600\.jpg/)
  })

  it('falls back to the first hero image, then to none', () => {
    const hero = toProjectListingData(listItem({ previewImage: null, heroImages: [image('hero', 'h'), image('second', 's')] } as Partial<ProjectListItem>))
    assert.match(hero.thumbnail ?? '', /hero-800x600\.jpg/)
    assert.equal(toProjectListingData(listItem({ previewImage: null, heroImages: null } as Partial<ProjectListItem>)).thumbnail, undefined)
  })
})

describe('the page header (HeaderGenerator)', () => {
  const render = (heroMedia: unknown, fallbackImage?: ImageWithAltValue) =>
    renderToStaticMarkup(createElement(HeaderGenerator, { heroMedia: heroMedia as HeroMediaValue | null, fallbackImage }))

  it('is the first hero image, not the fallback image', () => {
    const markup = render([image('hero', 'h')], image('preview'))
    assert.match(markup, /hero-800x600\.jpg/)
    assert.doesNotMatch(markup, /preview-800x600/)
  })

  it("is the project's preview image when there is no hero media", () => {
    assert.match(render(null, image('preview')), /preview-800x600\.jpg/)
    assert.match(render([], image('preview')), /preview-800x600\.jpg/)
  })

  it('is the default image with neither', () => {
    const markup = render(null)
    assert.match(markup, /<img\b/)
    assert.doesNotMatch(markup, /800x600/)
  })
})

describe('the project and blog post pages', () => {
  const project = read('app/projects/[slug]/page.tsx')
  const blogPost = read('app/blog/[slug]/page.tsx')

  it("pass the project's preview image to the header, and nothing on a blog post", () => {
    assert.match(project, /<HeaderGenerator[^>]*fallbackImage=\{previewImage\}/)
    assert.doesNotMatch(blogPost, /fallbackImage=/)
  })

  it('share the SEO image, then the preview image (project) or the first hero image (blog post)', () => {
    assert.match(project, /image: \[content\.seo\?\.image, content\.previewImage\]\.find\(hasAsset\)/)
    assert.match(blogPost, /image: \[content\.seo\?\.image, content\.heroImage\]\.find\(hasAsset\)/)
  })

  it('no longer read Content image', () => {
    for (const path of ['sanity/lib/queries.ts', 'app/projects/[slug]/page.tsx', 'app/blog/[slug]/page.tsx', 'app/projects/__components/projectListing.ts', 'app/components/HeaderGenerator.tsx', 'app/design-system/demoData.ts']) {
      assert.doesNotMatch(read(path), /contentImage/, path)
    }
  })
})
