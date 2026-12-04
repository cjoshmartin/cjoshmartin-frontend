import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  DEFAULT_IMAGE,
  documentPath,
  documentTitle,
  pageMetadata,
  pageTitle,
  SITE_DESCRIPTION,
} from '../lib/seo.ts'

describe('page titles and paths', () => {
  it('name the section and the site after the page title', () => {
    assert.equal(documentTitle('blogPost', 'A post'), "A post - Blog - Josh Martin's Website")
    assert.equal(documentTitle('project', 'A project'), "A project - Projects - Josh Martin's Website")
    assert.equal(documentTitle('homePage', 'Home'), "Home - Josh Martin's Website")
    assert.equal(documentTitle('flexPage', 'Portfolio'), "Portfolio - Josh Martin's Website")
    assert.equal(pageTitle('Blog'), "Blog - Josh Martin's Website")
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
    const metadata = pageMetadata({ path: '/blog', title: pageTitle('Blog'), shareTitle: 'Blog', description: 'Posts.' })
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

  it('uses the bare origin for the home page and the site description when there is none', () => {
    const metadata = pageMetadata({ path: '/', title: 'Home', shareTitle: 'Home', description: '  ' })
    assert.deepEqual(metadata.alternates, { canonical: 'https://cjoshmartin.com' })
    assert.equal(metadata.description, SITE_DESCRIPTION)
  })

  it('adds the article tags, and falls back to the title for missing alt text', () => {
    const metadata = pageMetadata({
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
