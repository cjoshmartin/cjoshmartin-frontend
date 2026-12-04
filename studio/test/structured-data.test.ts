/**
 * The SEO preview's Structured data tab shows the JSON-LD the site outputs. The Studio builds it
 * with its own copy of the site's code (lib/structured-data.ts), so these tests check that the copy
 * gives the same JSON as the Next.js app's lib/structuredData.ts.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import * as app from '../../lib/structuredData.ts'
import {
  articleJsonLd,
  homePageJsonLd,
  PERSON_ID,
  personName,
  WEBSITE_ID,
} from '../lib/structured-data'

const SITE = {
  name: "Josh Martin's Website",
  description: 'The work of Josh Martin.',
  sections: {blogPost: 'Blog', project: 'Projects'},
}

const PERSON = {
  firstName: 'Josh',
  lastName: 'Martin',
  jobTitle: 'React.JS Developer',
  location: 'Fishers, Indiana',
  github: 'http://github.com/cjoshmartin',
  imageUrl: 'https://cdn.sanity.io/p.jpg',
}

describe('structured data', () => {
  it('uses the same ids as the site', () => {
    assert.equal(WEBSITE_ID, app.WEBSITE_ID)
    assert.equal(PERSON_ID, app.PERSON_ID)
  })

  it('names people as the site does', () => {
    for (const person of [PERSON, {firstName: ' Josh '}, {firstName: ' '}, null, undefined]) {
      assert.equal(personName(person), app.personName(person))
    }
  })

  it('gives the home page the same JSON as the site', () => {
    for (const page of [
      {title: 'Home', description: null, person: PERSON},
      {title: 'Home', description: ' Own description. ', person: {firstName: 'Josh'}},
      {title: 'Home', person: null},
    ]) {
      assert.deepEqual(homePageJsonLd(SITE, page), app.homePageJsonLd(SITE, page))
    }
  })

  it('gives blog posts and projects the same JSON as the site', () => {
    for (const article of [
      {
        type: 'BlogPosting' as const,
        path: '/blog/a-post',
        headline: 'A post',
        description: 'Intro.',
        images: ['https://cdn.sanity.io/16x9.jpg', 'https://cdn.sanity.io/4x3.jpg'],
        datePublished: '2019-03-05',
        dateModified: '2026-11-26T21:01:36Z',
        section: 'Blog',
        author: {firstName: 'Josh', lastName: 'Martin'},
      },
      {
        type: 'Article' as const,
        path: '/projects/p',
        headline: 'P',
        images: [],
        keywords: ['React Native', 'Redux'],
        section: 'Projects',
        author: null,
      },
    ]) {
      assert.deepEqual(articleJsonLd(SITE, article), app.articleJsonLd(SITE, article))
    }
  })
})
