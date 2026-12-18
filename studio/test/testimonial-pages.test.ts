/**
 * Testimonial pages in the Studio (REP-239): the slug field and the rules that make a slug from
 * the name, the testimonial-slugs migration, and the "Used on" list (the testimonial's page, Home,
 * the projects that use it, /screen). The queries run in groq-js on made-up documents; nothing here
 * reads a dataset.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {evaluate, parse} from 'groq-js'
import {firstValueFrom, from, type Observable} from 'rxjs'
import type {DocumentLocationResolver, DocumentLocationsState} from 'sanity/presentation'

import * as site from '../../lib/seo-rules.ts'
import migration from '../migrations/2026-12-18-testimonial-slugs'
import {
  duplicatesMessage,
  MIGRATED_TYPES,
  planTestimonialSlugs,
  publishedId,
  type SlugDocument,
} from '../migrations/2026-12-18-testimonial-slugs/changes'
import {
  locations,
  mainDocuments,
  selectProjection,
  TESTIMONIAL_LOCATIONS_QUERY,
  testimonialLocations,
} from '../presentation/resolve'
import {
  slugifyName,
  testimonialPath,
  testimonialSlug,
  testimonialSlugSource,
} from '../lib/testimonial-slug'
import {testimonial} from '../schemaTypes/documents/testimonial'

interface FieldSettings {
  name: string
  type?: string
  group?: unknown
  description?: unknown
  options?: {source?: unknown; slugify?: unknown}
  components?: {input?: unknown}
  validation?: unknown
}

const fields = testimonial.fields as FieldSettings[]
const slugField = fields.find((field) => field.name === 'slug')

/** The nine migrated testimonials (REP-239, J-7). */
const MIGRATED: Array<[string, string, string]> = [
  ['Austin', 'Akers', 'austin-akers'],
  ['Justin', 'Zalewski', 'justin-zalewski'],
  ['Brandon', 'Jones', 'brandon-jones'],
  ['Deepika', 'Ramachandran', 'deepika-ramachandran'],
  ['Zhen', 'Long', 'zhen-long'],
  ['Alex', 'Wasik', 'alex-wasik'],
  ['Edward', 'Ai', 'edward-ai'],
  ['Hunter', 'Husar', 'hunter-husar'],
  ['Andy', 'Fate', 'andy-fate'],
]

/** The documents as the migration runner hands them over: an async iterable. */
async function* each(documents: SlugDocument[]): AsyncIterable<SlugDocument> {
  for (const document of documents) yield document
}

const doc = (_id: string, firstName?: string, lastName?: string, slug?: string): SlugDocument => ({
  _id,
  _type: 'testimonial',
  firstName,
  lastName,
  ...(slug ? {slug: {current: slug}} : {}),
})

describe('the testimonial slug', () => {
  it('comes after the last name, in the Content tab, with the design text', () => {
    assert.ok(slugField, 'no slug field')
    const names = fields.map((field) => field.name)
    assert.equal(names.indexOf('slug'), names.indexOf('lastName') + 1)
    assert.equal(slugField.type, 'slug')
    assert.equal(slugField.group, 'content')
    assert.equal(slugField.description, 'Required. Generated from the name.')
    assert.ok(slugField.components?.input, 'no page note under the slug')
    assert.ok(slugField.validation, 'not required')
  })

  it('is generated from the first and last name', () => {
    const source = slugField?.options?.source as (document: object) => string
    const slugify = slugField?.options?.slugify as (value: string) => string
    assert.equal(slugify(source({firstName: 'REP-239', lastName: 'Test'})), 'rep-239-test')
    for (const [firstName, lastName, slug] of MIGRATED) {
      assert.equal(slugify(source({firstName, lastName})), slug)
      assert.equal(testimonialSlug({firstName, lastName}), slug)
    }
  })

  it('keeps lowercase letters, digits and single hyphens only', () => {
    assert.equal(slugifyName('Zoë  Ångström-Smith'), 'zoe-angstrom-smith')
    assert.equal(slugifyName(" O'Brien, Jr. "), 'o-brien-jr')
    assert.equal(slugifyName('  '), '')
    assert.equal(testimonialSlugSource({firstName: 'Andy'}), 'Andy')
  })

  it('is the page address the site uses', () => {
    assert.equal(testimonialPath('andy-fate'), '/testimonials/andy-fate')
    assert.equal(testimonialPath('andy-fate'), site.testimonialPath('andy-fate'))
  })
})

describe('the testimonial-slugs migration', () => {
  it('only reads testimonials', () => {
    assert.deepEqual(migration.documentTypes, ['testimonial'])
    assert.deepEqual([...MIGRATED_TYPES], ['testimonial'])
  })

  it('gives the nine migrated testimonials <first>-<last>', () => {
    const plan = planTestimonialSlugs(
      MIGRATED.map(([first, last], index) => doc(`testimonial-${index + 1}`, first, last)),
    )
    assert.deepEqual(
      plan.patches.map((patch) => patch.slug),
      MIGRATED.map(([, , slug]) => slug),
    )
    assert.deepEqual(plan.duplicates, [])
  })

  it('gives drafts a slug too, and leaves testimonials that have one alone', () => {
    const plan = planTestimonialSlugs([
      doc('testimonial-9', 'Andy', 'Fate'),
      doc('drafts.testimonial-9', 'Andy', 'Fate'),
      doc('testimonial-7', 'Edward', 'Ai', 'ed'),
      doc('drafts.new', 'REP-239', 'Draft'),
    ])
    assert.deepEqual(plan.patches, [
      {_id: 'testimonial-9', slug: 'andy-fate'},
      {_id: 'drafts.testimonial-9', slug: 'andy-fate'},
      {_id: 'drafts.new', slug: 'rep-239-draft'},
    ])
    assert.deepEqual(plan.duplicates, [])
  })

  it('changes nothing on a second run', () => {
    const plan = planTestimonialSlugs(
      MIGRATED.map(([first, last, slug], index) =>
        doc(`testimonial-${index + 1}`, first, last, slug),
      ),
    )
    assert.deepEqual(plan.patches, [])
  })

  it('finds two testimonials that would share a slug, also with an existing slug', () => {
    const plan = planTestimonialSlugs([
      doc('testimonial-1', 'Alex', 'Wasik'),
      doc('testimonial-2', 'Alex', 'Wasik'),
      doc('testimonial-3', 'Andy', 'Fate', 'zhen-long'),
      doc('drafts.testimonial-4', 'Zhen', 'Long'),
    ])
    assert.deepEqual(plan.duplicates, [
      {slug: 'alex-wasik', ids: ['testimonial-1', 'testimonial-2']},
      {slug: 'zhen-long', ids: ['testimonial-3', 'testimonial-4']},
    ])
    assert.match(duplicatesMessage(plan.duplicates), /Nothing was written/)
  })

  it('writes nothing when two would share a slug', async () => {
    const documents = [doc('testimonial-1', 'Alex', 'Wasik'), doc('testimonial-2', 'Alex', 'Wasik')]
    const run = migration.migrate as unknown as (
      documents: () => AsyncIterable<SlugDocument>,
      context: unknown,
    ) => AsyncIterable<unknown>
    const written: unknown[] = []
    await assert.rejects(async () => {
      for await (const mutation of run(() => each(documents), {})) written.push(mutation)
    }, /alex-wasik/)
    assert.deepEqual(written, [])
  })

  it('yields one slug patch per testimonial without a slug', async () => {
    const documents = [
      doc('testimonial-9', 'Andy', 'Fate'),
      doc('testimonial-7', 'Edward', 'Ai', 'edward-ai'),
    ]
    const run = migration.migrate as unknown as (
      documents: () => AsyncIterable<SlugDocument>,
      context: unknown,
    ) => AsyncIterable<{id: string; patches: Array<{path: unknown[]; op: {value: unknown}}>}>
    const written = []
    for await (const mutation of run(() => each(documents), {})) written.push(mutation)
    assert.equal(written.length, 1)
    assert.equal(written[0]?.id, 'testimonial-9')
    assert.deepEqual(written[0]?.patches[0]?.op.value, {_type: 'slug', current: 'andy-fate'})
  })

  it('counts drafts and release versions as the same testimonial', () => {
    assert.equal(publishedId('drafts.testimonial-9'), 'testimonial-9')
    assert.equal(publishedId('versions.rSummer.testimonial-9'), 'testimonial-9')
    assert.equal(publishedId('testimonial-9'), 'testimonial-9')
  })

  it('skips a testimonial without a name', () => {
    const plan = planTestimonialSlugs([doc('drafts.empty')])
    assert.deepEqual(plan, {patches: [], unnamed: ['drafts.empty'], duplicates: []})
  })
})

const ref = (id: string) => ({_type: 'reference', _ref: id, _key: id})
const DATASET = [
  {
    _id: 'testimonial-9',
    _type: 'testimonial',
    firstName: 'Andy',
    lastName: 'Fate',
    slug: {current: 'andy-fate'},
  },
  {_id: 'testimonial-5', _type: 'testimonial', firstName: 'Zhen', lastName: 'Long'},
  {
    _id: 'project-1',
    _type: 'project',
    title: 'NextMe 2.0',
    slug: {current: 'nextme'},
    date: '2024-01-01',
    testimonials: [ref('testimonial-9')],
  },
  {
    _id: 'project-2',
    _type: 'project',
    title: 'Maker thing',
    audience: 'MAK',
    slug: {current: 'maker-thing'},
    date: '2020-01-01',
    testimonials: [ref('testimonial-5'), ref('testimonial-9')],
  },
  {
    _id: 'project-3',
    _type: 'project',
    title: 'Unlisted first',
    slug: {current: 'unlisted-first'},
    date: '2022-01-01',
    isUnlisted: true,
    testimonials: [ref('testimonial-5')],
  },
  {_id: 'blogPost-1', _type: 'blogPost', title: 'A post', slug: {current: 'a-post'}},
]

/** listenQuery as Presentation calls it, answered by groq-js from DATASET. */
const documentStore = {
  listenQuery: (query: string, params: Record<string, unknown>): Observable<unknown> =>
    from(
      Promise.resolve(evaluate(parse(query, {params}), {dataset: DATASET, params})).then((value) =>
        value.get(),
      ),
    ),
}

async function resolveLocations(type: string, id: string) {
  const result = (locations as DocumentLocationResolver)(
    {id, type, version: undefined, perspectiveStack: ['drafts']},
    {documentStore} as never,
  )
  return result && 'pipe' in result
    ? firstValueFrom(result as Observable<DocumentLocationsState | null | undefined>)
    : result
}

describe('the "Used on" list', () => {
  it("lists a testimonial's page, Home, the projects that use it, and /screen when first", async () => {
    assert.deepEqual(await resolveLocations('testimonial', 'testimonial-9'), {
      locations: [
        {title: 'Testimonial page', href: '/testimonials/andy-fate'},
        {title: 'Home', href: '/'},
        {title: 'NextMe 2.0', href: '/projects/nextme'},
        {title: 'Maker thing', href: '/projects/maker-thing'},
        {title: 'Projects screen (first testimonial)', href: '/screen'},
      ],
    })
  })

  it('leaves out the page before the slug exists, and /screen for an unlisted project', async () => {
    assert.deepEqual(await resolveLocations('testimonial', 'testimonial-5'), {
      locations: [
        {title: 'Home', href: '/'},
        {title: 'Unlisted first', href: '/projects/unlisted-first'},
        {title: 'Maker thing', href: '/projects/maker-thing'},
        {title: 'Projects screen (first testimonial)', href: '/screen'},
      ],
    })
    // Only unlisted projects have it first: /screen leaves those out.
    assert.deepEqual(
      testimonialLocations({projects: [{title: 'U', slug: 'u', first: true, listed: false}]})
        .locations,
      [
        {title: 'Home', href: '/'},
        {title: 'U', href: '/projects/u'},
      ],
    )
  })

  it('keeps the other types as they were', async () => {
    assert.deepEqual(await resolveLocations('blogPost', 'blogPost-1'), {
      locations: [
        {title: 'A post', href: '/blog/a-post'},
        {title: 'Blog', href: '/blog'},
      ],
    })
    assert.deepEqual(await resolveLocations('homePage', 'homePage'), {
      locations: [{title: 'Home', href: '/'}],
    })
    assert.equal(await resolveLocations('person', 'person-1'), undefined)
  })

  it('selects fields with a GROQ projection', () => {
    assert.equal(
      selectProjection({title: 'title', slug: 'slug.current'}),
      '{"title": title, "slug": slug.current}',
    )
    assert.match(TESTIMONIAL_LOCATIONS_QUERY, /references\(\$id\)/)
  })

  it('opens the testimonial when the preview shows its page', () => {
    const route = (mainDocuments as Array<{route: string; filter: string}>).find(
      (candidate) => candidate.route === '/testimonials/:slug',
    )
    assert.equal(route?.filter, '_type == "testimonial" && slug.current == $slug')
  })
})
