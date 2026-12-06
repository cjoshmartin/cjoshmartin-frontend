import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { documentPath, documentSection, documentTitle, homePageTitle, pageMetadata, pageTitle, type SiteSeo } from '../lib/seo.ts'

/** The site-wide values as Site settings (in Sanity) holds them. */
const DEFAULT_IMAGE = { url: 'https://cdn.sanity.io/default.jpg', width: 1200, height: 630, alt: 'Code on a laptop screen' }
const SITE: SiteSeo = {
  name: "Josh Martin's Website",
  description: 'The work of Josh Martin.',
  defaultImage: DEFAULT_IMAGE,
  sections: { blogPost: 'Blog', project: 'Projects' },
}

describe('page titles and paths', () => {
  it('name the section and the site after the page title', () => {
    assert.equal(documentTitle(SITE, 'blogPost', 'A post'), "A post - Blog - Josh Martin's Website")
    assert.equal(documentTitle(SITE, 'project', 'A project'), "A project - Projects - Josh Martin's Website")
    assert.equal(documentTitle(SITE, 'homePage', 'Home'), "Home - Josh Martin's Website")
    assert.equal(documentTitle(SITE, 'flexPage', 'Portfolio'), "Portfolio - Josh Martin's Website")
    assert.equal(pageTitle(SITE, 'Blog'), "Blog - Josh Martin's Website")
    // A title that is the site name is not followed by it again.
    assert.equal(pageTitle(SITE, SITE.name), "Josh Martin's Website")
    assert.equal(documentSection(SITE, 'project'), 'Projects')
    assert.equal(documentSection(SITE, 'flexPage'), undefined)
  })

  it('leave out an empty section or site name', () => {
    const bare = { ...SITE, name: '', sections: { blogPost: '', project: '' } }
    assert.equal(documentTitle(bare, 'blogPost', 'A post'), 'A post')
  })

  it('put each document type at its route', () => {
    assert.equal(documentPath('homePage'), '/')
    assert.equal(documentPath('blogPost', 'a'), '/blog/a')
    assert.equal(documentPath('project', 'a'), '/projects/a')
    assert.equal(documentPath('flexPage', 'a'), '/flex/a')
  })
})

describe('pageMetadata', () => {
  it('sets the canonical URL, og:url and the required Open Graph and X tags', () => {
    const metadata = pageMetadata(SITE, { path: '/blog', title: pageTitle(SITE, 'Blog'), shareTitle: 'Blog', description: 'Posts.' })
    assert.equal(metadata.title, "Blog - Josh Martin's Website")
    assert.equal(metadata.description, 'Posts.')
    assert.deepEqual(metadata.alternates, { canonical: 'https://cjoshmartin.com/blog' })
    assert.equal(metadata.robots, undefined)
    assert.deepEqual(metadata.openGraph, {
      url: 'https://cjoshmartin.com/blog',
      title: 'Blog',
      description: 'Posts.',
      siteName: "Josh Martin's Website",
      locale: 'en_US',
      images: [DEFAULT_IMAGE],
      type: 'website',
    })
    assert.deepEqual(metadata.twitter, {
      card: 'summary_large_image',
      title: 'Blog',
      description: 'Posts.',
      images: [{ url: DEFAULT_IMAGE.url, alt: DEFAULT_IMAGE.alt }],
    })
  })

  it("titles the home page with its SEO title, else the site name (never the document's title)", () => {
    assert.equal(homePageTitle(SITE, undefined), "Josh Martin's Website")
    assert.equal(homePageTitle(SITE, '  '), "Josh Martin's Website")
    assert.equal(homePageTitle(SITE, ' Freelance programmer '), 'Freelance programmer')
    assert.equal(documentTitle(SITE, 'homePage', homePageTitle(SITE, null)), "Josh Martin's Website")
    assert.equal(
      documentTitle(SITE, 'homePage', homePageTitle(SITE, 'Freelance programmer')),
      "Freelance programmer - Josh Martin's Website",
    )
  })

  it('uses the bare origin for the home page and the site description when there is none', () => {
    const metadata = pageMetadata(SITE, { path: '/', title: 'Home', shareTitle: 'Home', description: '  ' })
    assert.deepEqual(metadata.alternates, { canonical: 'https://cjoshmartin.com' })
    assert.equal(metadata.description, SITE.description)
  })

  it('uses a summary card without an image when Site settings has no default image', () => {
    const metadata = pageMetadata({ ...SITE, defaultImage: undefined }, { path: '/blog', title: 'Blog', shareTitle: 'Blog' })
    assert.deepEqual((metadata.openGraph as { images: unknown[] }).images, [])
    assert.deepEqual(metadata.twitter, { card: 'summary', title: 'Blog', description: SITE.description, images: [] })
  })

  it('adds the article tags, and falls back to the title for missing alt text', () => {
    const metadata = pageMetadata(SITE, {
      path: '/projects/p',
      title: 'P',
      shareTitle: 'P',
      description: 'Intro.',
      image: { url: 'https://cdn.sanity.io/x.jpg', width: 1200, height: 630 },
      type: 'article',
      publishedTime: '2024-01-31',
      modifiedTime: '2026-11-26T10:00:00Z',
      section: 'Projects',
      tags: ['React Native'],
      noIndex: true,
    })
    assert.deepEqual(metadata.robots, { index: false, follow: true })
    assert.deepEqual(metadata.openGraph, {
      url: 'https://cjoshmartin.com/projects/p',
      title: 'P',
      description: 'Intro.',
      siteName: "Josh Martin's Website",
      locale: 'en_US',
      images: [{ url: 'https://cdn.sanity.io/x.jpg', width: 1200, height: 630, alt: 'P' }],
      type: 'article',
      publishedTime: '2024-01-31',
      modifiedTime: '2026-11-26T10:00:00Z',
      authors: ['https://cjoshmartin.com'],
      section: 'Projects',
      tags: ['React Native'],
    })
  })
})
