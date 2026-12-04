import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { SiteSeo } from '../lib/seo-rules.ts'
import { articleJsonLd, homePageJsonLd, jsonLdScript, PERSON_ID, WEBSITE_ID } from '../lib/structuredData.ts'

/** The site-wide values as Site settings (in Sanity) holds them. */
const SITE: SiteSeo = {
  name: "Josh Martin's Website",
  description: 'The work of Josh Martin.',
  sections: { blogPost: 'Blog', project: 'Projects' },
}

describe('home page structured data', () => {
  it('describes the site, the profile page and its person', () => {
    const data = homePageJsonLd(SITE, {
      title: 'Home',
      description: null,
      person: {
        firstName: 'Josh',
        lastName: 'Martin',
        jobTitle: 'React.JS Developer',
        location: 'Fishers, Indiana',
        github: 'http://github.com/cjoshmartin',
        imageUrl: 'https://cdn.sanity.io/p.jpg',
      },
    })
    const [website, profile, person] = data['@graph'] as Record<string, unknown>[]
    assert.equal(data['@context'], 'https://schema.org')
    assert.deepEqual(website, {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: 'https://cjoshmartin.com',
      name: "Josh Martin's Website",
      description: 'The work of Josh Martin.',
      inLanguage: 'en-US',
      publisher: { '@id': PERSON_ID },
    })
    assert.equal(profile!['@type'], 'ProfilePage')
    assert.deepEqual(profile!.mainEntity, { '@id': PERSON_ID })
    assert.equal(profile!.description, website!.description)
    assert.deepEqual(person, {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: 'Josh Martin',
      url: 'https://cjoshmartin.com',
      jobTitle: 'React.JS Developer',
      image: 'https://cdn.sanity.io/p.jpg',
      homeLocation: { '@type': 'Place', name: 'Fishers, Indiana' },
      sameAs: ['http://github.com/cjoshmartin'],
    })
  })

  it('leaves out unknown person details and never includes an email address', () => {
    const data = homePageJsonLd(SITE, { title: 'Home', person: { firstName: 'Josh', lastName: ' ', email: 'a@b.c' } as never })
    const person = (data['@graph'] as Record<string, unknown>[])[2]
    assert.deepEqual(person, { '@type': 'Person', '@id': PERSON_ID, name: 'Josh', url: 'https://cjoshmartin.com' })
  })
})

describe('article structured data', () => {
  it('describes a blog post with its images, dates, author and keywords', () => {
    assert.deepEqual(
      articleJsonLd(SITE, {
        type: 'BlogPosting',
        path: '/blog/a-post',
        headline: 'A post',
        description: 'Intro.',
        images: ['https://cdn.sanity.io/16x9.jpg', 'https://cdn.sanity.io/4x3.jpg'],
        datePublished: '2019-03-05',
        dateModified: '2026-11-26T21:01:36Z',
        section: 'Blog',
        keywords: ['React', 'Expo'],
        author: { firstName: 'Josh', lastName: 'Martin' },
      }),
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        '@id': 'https://cjoshmartin.com/blog/a-post#article',
        url: 'https://cjoshmartin.com/blog/a-post',
        mainEntityOfPage: 'https://cjoshmartin.com/blog/a-post',
        headline: 'A post',
        description: 'Intro.',
        image: ['https://cdn.sanity.io/16x9.jpg', 'https://cdn.sanity.io/4x3.jpg'],
        datePublished: '2019-03-05',
        dateModified: '2026-11-26T21:01:36Z',
        author: { '@type': 'Person', '@id': PERSON_ID, name: 'Josh Martin', url: 'https://cjoshmartin.com' },
        articleSection: 'Blog',
        keywords: 'React, Expo',
        inLanguage: 'en-US',
        isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID, name: "Josh Martin's Website", url: 'https://cjoshmartin.com' },
      },
    )
  })

  it('leaves out what a page does not have', () => {
    const data = articleJsonLd(SITE, { type: 'Article', path: '/projects/p', headline: 'P', images: [], author: null })
    for (const key of ['description', 'image', 'datePublished', 'dateModified', 'author', 'articleSection', 'keywords']) {
      assert.equal(key in data, false, key)
    }
  })
})

describe('jsonLdScript', () => {
  it('escapes < so text cannot close the script element', () => {
    const script = jsonLdScript({ headline: '</script><script>alert(1)</script>' })
    assert.equal(script.includes('<'), false)
    assert.deepEqual(JSON.parse(script), { headline: '</script><script>alert(1)</script>' })
  })
})
