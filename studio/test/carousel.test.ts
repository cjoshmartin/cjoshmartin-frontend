/**
 * CAROUSEL (docs/carousel-spec.md): the Carousel block of blog post and project bodies. Only those
 * bodies offer it, it needs at least 2 images, and every image needs alt text. Validated with
 * Sanity's own validateDocument against a small schema holding the real types.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {createSchema, defineType, validateDocument, type ArraySchemaType} from 'sanity'

import {blockContent, postBody} from '../schemaTypes/objects/block-content'
import {carousel, carouselImage} from '../schemaTypes/objects/carousel'
import {blogPost} from '../schemaTypes/documents/blog-post'
import {project} from '../schemaTypes/documents/project'
import {flexPage} from '../schemaTypes/documents/flex-page'

const memberTypes = (type: unknown) => ((type as ArraySchemaType).of as unknown as Array<{type: string}>).map((m) => m.type)
const field = (doc: unknown, name: string) =>
  ((doc as {fields: Array<{name: string; type: string}>}).fields.find((f) => f.name === name))?.type

const PHOTO = 'image-bbbb2222-1600x1200-jpg'
const image = (alt?: string) => ({
  _type: 'carouselImage',
  _key: `i${Math.random().toString(36).slice(2, 8)}`,
  asset: {_type: 'reference', _ref: PHOTO},
  ...(alt === undefined ? {} : {alt}),
})

const testDoc = defineType({name: 'carouselTest', type: 'document', fields: [{name: 'c', type: 'carousel'}]})
const schema = createSchema({name: 'test', types: [carousel, carouselImage, testDoc]})
// The image privacy rules ask the dataset about each asset: this one is a clean JPEG.
const client = {fetch: async () => ({mimeType: 'image/jpeg', privacy: {status: 'clean', version: 'x'}})}

async function errors(images: unknown[] | undefined): Promise<string[]> {
  const markers = await validateDocument({
    document: {_id: 'drafts.t', _type: 'carouselTest', _createdAt: '', _updatedAt: '', _rev: 'r', c: {_type: 'carousel', ...(images ? {images} : {})}},
    // A workspace with only what validation reads; messages are the rules' own, so `t` is a stub.
    workspace: {schema, getClient: () => client, i18n: {t: (key: string) => key, loadNamespaces: async () => undefined, currentLocale: {id: 'en-US'}, locales: []}},
    getDocumentExists: async () => true,
    environment: 'studio',
  } as never)
  return markers.filter((m) => m.level === 'error').map((m) => `${m.path.join('.')}: ${m.message}`)
}

describe('Carousel block', () => {
  it('is offered in blog post and project bodies, right after the image block, and nowhere else', () => {
    assert.equal(field(blogPost, 'body'), 'postBody')
    assert.equal(field(project, 'body'), 'postBody')
    assert.equal(field(flexPage, 'body'), 'blockContent')
    const members = memberTypes(postBody)
    assert.equal(members[members.indexOf('imageBlock') + 1], 'carousel')
    // Sources (SOURCES) and Link list (LINKLIST) are the other blocks only post bodies have.
    const postBodyOnly = ['carousel', 'sources', 'linkList']
    assert.deepEqual(members.filter((m) => !postBodyOnly.includes(m)), memberTypes(blockContent))
    assert.ok(!memberTypes(blockContent).includes('carousel'))
  })

  it('needs at least 2 images', async () => {
    assert.match((await errors(undefined)).join('\n'), /images/)
    assert.match((await errors([image('One')])).join('\n'), /at least 2 images/)
    assert.deepEqual(await errors([image('One'), image('Two')]), [])
  })

  it('needs alt text on every image, as an error that blocks publishing', async () => {
    const found = await errors([image('One'), image()])
    assert.equal(found.length, 1)
    assert.match(found[0]!, /alt: Add alternative text/)
    assert.match((await errors([image('One'), image('IMG_1234.jpg')])).join('\n'), /looks like a file name/)
  })
})
