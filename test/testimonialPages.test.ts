/**
 * Testimonial pages (REP-239): the sitemap lists the testimonials that have a slug, the page's query
 * finds a testimonial and its listed developer projects, and the page's description and Review
 * structured data. The queries run in groq-js on made-up documents, not on a dataset.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { evaluate, parse } from 'groq-js'

import { cutDescription, DESCRIPTION_MAX_LENGTH, testimonialPath, type SiteSeo } from '../lib/seo-rules.ts'
import { PERSON_ID, reviewJsonLd, WEBSITE_ID } from '../lib/structuredData.ts'
import { SITEMAP_QUERY, TESTIMONIAL_PAGE_QUERY } from '../sanity/lib/queries.ts'

const SITE: SiteSeo = {
  name: "Josh Martin's Website",
  description: 'The work of Josh Martin.',
  sections: { blogPost: 'Blog', project: 'Projects' },
}

async function run(query: string, dataset: object[], params: Record<string, unknown> = {}) {
  const value = await evaluate(parse(query, { params }), { dataset, params })
  return value.get()
}

const slug = (current: string) => ({ _type: 'slug', current })
const ref = (id: string) => ({ _type: 'reference', _ref: id, _key: id })

const testimonial = (id: string, first: string, last: string, slugValue?: string) => ({
  _id: id,
  _type: 'testimonial',
  _updatedAt: '2026-12-18T10:00:00Z',
  firstName: first,
  lastName: last,
  ...(slugValue ? { slug: slug(slugValue) } : {}),
})

const project = (id: string, fields: Record<string, unknown>) => ({
  _id: id,
  _type: 'project',
  _updatedAt: '2026-12-01T10:00:00Z',
  audience: 'DEV',
  ...fields,
})

describe('the sitemap query', () => {
  const dataset = [
    { _id: 'homePage', _type: 'homePage', _updatedAt: '2026-12-10T10:00:00Z' },
    project('project-1', { slug: slug('listed'), date: '2024-01-01' }),
    project('project-2', { slug: slug('unlisted'), date: '2024-01-02', isUnlisted: true }),
    project('project-3', { date: '2024-01-03' }),
    testimonial('testimonial-1', 'Andy', 'Fate', 'andy-fate'),
    testimonial('testimonial-2', 'Edward', 'Ai', 'edward-ai'),
    testimonial('testimonial-3', 'No', 'Slug'),
  ]

  it('lists the testimonials that have a slug, and no other', async () => {
    const pages = (await run(SITEMAP_QUERY, dataset)) as Array<{ _type: string; slug: string | null }>
    assert.deepEqual(
      pages.filter((page) => page._type === 'testimonial').map((page) => page.slug),
      ['andy-fate', 'edward-ai'],
    )
  })

  it('still lists the home page and the listed projects, without unlisted or slugless ones', async () => {
    const pages = (await run(SITEMAP_QUERY, dataset)) as Array<{ _type: string; slug: string | null }>
    assert.deepEqual(
      pages.filter((page) => page._type !== 'testimonial').map((page) => `${page._type}:${page.slug}`),
      ['homePage:null', 'project:listed'],
    )
  })

  it('lists no testimonial before the slugs exist', async () => {
    const withoutSlugs = dataset.map((document) =>
      document._type === 'testimonial' ? { ...document, slug: undefined } : document,
    )
    const pages = (await run(SITEMAP_QUERY, withoutSlugs)) as Array<{ _type: string }>
    assert.equal(pages.filter((page) => page._type === 'testimonial').length, 0)
  })
})

describe('the testimonial page query', () => {
  const dataset = [
    testimonial('testimonial-1', 'Andy', 'Fate', 'andy-fate'),
    testimonial('testimonial-2', 'Edward', 'Ai', 'edward-ai'),
    project('project-old', { title: 'Older', slug: slug('older'), date: '2020-01-01', testimonials: [ref('testimonial-1')] }),
    project('project-new', { title: 'Newer', slug: slug('newer'), date: '2024-01-01', testimonials: [ref('testimonial-2'), ref('testimonial-1')] }),
    project('project-maker', { title: 'Maker', slug: slug('maker'), audience: 'MAK', testimonials: [ref('testimonial-1')] }),
    project('project-unlisted', { title: 'Unlisted', slug: slug('unlisted'), isUnlisted: true, testimonials: [ref('testimonial-1')] }),
    project('project-other', { title: 'Other', slug: slug('other'), testimonials: [ref('testimonial-2')] }),
  ]
  const params = (slugValue: string) => ({ slug: slugValue, audience: 'DEV' })

  it("finds the testimonial by its slug, with its listed developer projects, newest first", async () => {
    const page = (await run(TESTIMONIAL_PAGE_QUERY, dataset, params('andy-fate'))) as {
      _id: string
      projects: Array<{ title: string; slug: string }>
    }
    assert.equal(page._id, 'testimonial-1')
    assert.deepEqual(
      page.projects.map((project) => project.slug),
      ['newer', 'older'],
    )
  })

  it('gives no projects when no listed developer project uses it', async () => {
    const lonely = [testimonial('testimonial-9', 'Zhen', 'Long', 'zhen-long'), ...dataset]
    const page = (await run(TESTIMONIAL_PAGE_QUERY, lonely, params('zhen-long'))) as { projects: unknown[] }
    assert.deepEqual(page.projects, [])
  })

  it('finds nothing for an unknown slug', async () => {
    assert.equal(await run(TESTIMONIAL_PAGE_QUERY, dataset, params('nobody')), null)
  })
})

describe('the testimonial page', () => {
  it('lives at /testimonials/<slug>', () => {
    assert.equal(testimonialPath('andy-fate'), '/testimonials/andy-fate')
  })

  it('describes itself with the quote, cut to a description at a word', () => {
    assert.equal(cutDescription('  Short   quote.\n'), 'Short quote.')
    const long = 'word '.repeat(60).trim()
    const cut = cutDescription(long)
    assert.ok(cut.length <= DESCRIPTION_MAX_LENGTH, `${cut.length} characters`)
    assert.ok(cut.endsWith('word…'), cut)
  })

  it('has a Review of Josh by the testimonial\'s author, without a rating', () => {
    const data = reviewJsonLd(SITE, {
      path: '/testimonials/andy-fate',
      author: {
        firstName: 'Andy',
        lastName: 'Fate',
        jobTitle: 'Partner @ NextMe',
        link: 'https://www.linkedin.com/in/someone/',
      },
      body: 'Josh is a delight to work with.',
      reviewed: { firstName: 'Josh', lastName: 'Martin' },
    })
    assert.equal(data['@type'], 'Review')
    assert.equal(data.url, 'https://cjoshmartin.com/testimonials/andy-fate')
    assert.deepEqual(data.author, {
      '@type': 'Person',
      name: 'Andy Fate',
      jobTitle: 'Partner @ NextMe',
      url: 'https://www.linkedin.com/in/someone/',
    })
    assert.deepEqual(data.itemReviewed, {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: 'Josh Martin',
      url: 'https://cjoshmartin.com',
    })
    assert.equal(data.reviewBody, 'Josh is a delight to work with.')
    assert.deepEqual((data.isPartOf as { '@id': string })['@id'], WEBSITE_ID)
    assert.equal('reviewRating' in data, false)
  })

  it('leaves out what the author has not filled in', () => {
    const data = reviewJsonLd(SITE, {
      path: '/testimonials/zhen-long',
      author: { firstName: 'Zhen', lastName: 'Long', jobTitle: ' ', link: null },
      reviewed: { firstName: 'Josh', lastName: 'Martin' },
    })
    assert.deepEqual(data.author, { '@type': 'Person', name: 'Zhen Long' })
    assert.equal('reviewBody' in data, false)
  })
})
