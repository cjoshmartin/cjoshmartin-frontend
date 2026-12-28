/**
 * LINKLIST (docs/link-list-spec.md): the Link list block of blog post and project bodies. Only those
 * bodies offer it, it needs at least one link, and each link needs an http(s) URL and a title.
 * Pasting a link fills only its empty title. Validated with Sanity's own validateDocument against
 * a small schema holding the real types.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {createSchema, defineType, validateDocument, type ArraySchemaType} from 'sanity'

import {detailsLabel, fillPatches} from '../components/LinkDetailsInput'
import {blockContent, postBody} from '../schemaTypes/objects/block-content'
import {linkList, linkListItem} from '../schemaTypes/objects/link-list'

const memberTypes = (type: unknown) => ((type as ArraySchemaType).of as unknown as Array<{type: string}>).map((m) => m.type)

const testDoc = defineType({name: 'linkListTest', type: 'document', fields: [{name: 'l', type: 'linkList'}]})
const schema = createSchema({name: 'test', types: [linkList, linkListItem, testDoc]})
const link = (_key: string, extra: Record<string, unknown> = {}) => ({_type: 'linkListItem', _key, title: `Link ${_key}`, url: `https://example.com/${_key}`, ...extra})

async function errors(value: Record<string, unknown>): Promise<string[]> {
  const markers = await validateDocument({
    document: {_id: 'drafts.t', _type: 'linkListTest', _createdAt: '', _updatedAt: '', _rev: 'r', l: {_type: 'linkList', ...value}},
    // A workspace with only what validation reads; messages are the rules' own, so `t` is a stub.
    workspace: {schema, getClient: () => ({}), i18n: {t: (key: string) => key, loadNamespaces: async () => undefined, currentLocale: {id: 'en-US'}, locales: []}},
    getDocumentExists: async () => true,
    environment: 'studio',
  } as never)
  return markers
    .filter((m) => m.level === 'error')
    .map((m) => `${m.path.map((p) => (typeof p === 'object' && '_key' in p ? p._key : String(p))).join('.')}: ${m.message}`)
}

describe('Link list block', () => {
  it('is offered in blog post and project bodies only, just before Sources', () => {
    const members = memberTypes(postBody)
    assert.deepEqual(members.slice(-2), ['linkList', 'sources'])
    assert.ok(!memberTypes(blockContent).includes('linkList'))
  })

  it('needs at least one link, each with a title and an http(s) URL; the label is optional', async () => {
    assert.deepEqual(await errors({links: [link('a')]}), [])
    assert.deepEqual(await errors({label: 'Code', links: [link('a'), link('b')]}), [])
    assert.match((await errors({links: []})).join('\n'), /at least one link/)
    const found = (await errors({links: [link('a', {title: undefined}), link('b', {url: 'mailto:me@example.com'})]})).join('\n')
    assert.match(found, /a\.title/)
    assert.match(found, /b\.url/)
  })

  it('fills only an empty title from the page, never a publisher', () => {
    const metadata = {title: 'Deep linking', publisher: 'React Navigation'}
    const paths = (value: Record<string, string> | undefined) => fillPatches(value, metadata, ['title']).map((p) => [p.path.join('.'), p.value])
    assert.deepEqual(paths({url: 'https://reactnavigation.org/docs/deep-linking'}), [['title', 'Deep linking']])
    assert.deepEqual(paths({url: 'https://reactnavigation.org/docs/deep-linking', title: 'Mine'}), [])
    assert.equal(detailsLabel(['title']), 'title')
    assert.equal(detailsLabel(['title', 'publisher']), 'title and publisher')
  })
})
