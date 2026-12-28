/**
 * SOURCES (docs/sources-spec.md): the Sources block and Cite of blog post and project bodies. Only
 * those bodies offer them, a body has one Sources block, and a Cite must point at one of its
 * sources. Pasting a source's link fills its empty title and publisher from the site's
 * /api/link-metadata. Validated with Sanity's own validateDocument against a small schema holding
 * the real types.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {createSchema, defineType, validateDocument, type ArraySchemaType} from 'sanity'

import {citeLabel} from '../components/CiteEditorInline'
import {fillPatches} from '../components/LinkDetailsInput'
import {requestLinkMetadata} from '../lib/link-metadata'
import {bodySources, sourceLabel, sourceNumber} from '../lib/sources'
import {blockContent, postBody} from '../schemaTypes/objects/block-content'
import {cite, source, sources} from '../schemaTypes/objects/sources'

type Member = {type: string; of?: Array<{type: string}>}
const members = (type: unknown) => (type as ArraySchemaType).of as unknown as Member[]
const textBlock = (type: unknown) => members(type).find((m) => m.type === 'block')!

const testBody = defineType({name: 'testBody', type: 'array', of: [{type: 'block', of: [{type: 'cite'}]}, {type: 'sources'}]})
const testDoc = defineType({name: 'sourcesTest', type: 'document', fields: [{name: 'body', type: 'testBody'}]})
const schema = createSchema({name: 'test', types: [source, sources, cite, testBody, testDoc]})

const src = (_key: string, extra: Record<string, unknown> = {}) => ({_type: 'source', _key, title: `Source ${_key}`, url: `https://example.com/${_key}`, ...extra})
const sourcesBlock = (_key: string, items: unknown[]) => ({_type: 'sources', _key, sources: items})
const citing = (key: string | undefined) => ({
  _type: 'block',
  _key: `p${key}`,
  style: 'normal',
  markDefs: [],
  children: [{_type: 'span', _key: 's', text: 'Text', marks: []}, {_type: 'cite', _key: `c${key}`, ...(key ? {source: key} : {})}],
})

async function errors(body: unknown[]): Promise<string[]> {
  const markers = await validateDocument({
    document: {_id: 'drafts.t', _type: 'sourcesTest', _createdAt: '', _updatedAt: '', _rev: 'r', body},
    // A workspace with only what validation reads; messages are the rules' own, so `t` is a stub.
    workspace: {schema, getClient: () => ({}), i18n: {t: (key: string) => key, loadNamespaces: async () => undefined, currentLocale: {id: 'en-US'}, locales: []}},
    getDocumentExists: async () => true,
    environment: 'studio',
  } as never)
  return markers.filter((m) => m.level === 'error').map((m) => `${m.path.map((p) => (typeof p === 'object' && '_key' in p ? p._key : String(p))).join('.')}: ${m.message}`)
}

describe('Sources block and Cite', () => {
  it('are offered in blog post and project bodies only: Sources last in the Insert menu, Cite in the text', () => {
    const post = members(postBody).map((m) => m.type)
    assert.equal(post.at(-1), 'sources')
    assert.deepEqual(textBlock(postBody).of?.map((m) => m.type), ['cite'])
    assert.ok(!members(blockContent).some((m) => m.type === 'sources'))
    assert.equal(textBlock(blockContent).of, undefined)
  })

  it('needs a title and an http(s) URL on every source, and at least one source', async () => {
    assert.deepEqual(await errors([sourcesBlock('s', [src('a')])]), [])
    assert.match((await errors([sourcesBlock('s', [])])).join('\n'), /at least one source/)
    const found = (await errors([sourcesBlock('s', [src('a', {title: undefined}), src('b', {url: 'ftp://example.com/x'})])])).join('\n')
    assert.match(found, /a\.title/)
    assert.match(found, /b\.url/)
  })

  it('allows one Sources block per body', async () => {
    assert.match((await errors([sourcesBlock('s1', [src('a')]), sourcesBlock('s2', [src('b')])])).join('\n'), /Only one Sources block/)
  })

  it('needs every Cite to point at a source of the Sources block', async () => {
    assert.deepEqual(await errors([citing('a'), sourcesBlock('s', [src('a')])]), [])
    assert.match((await errors([citing(undefined), sourcesBlock('s', [src('a')])])).join('\n'), /Pick the source/)
    assert.match((await errors([citing('gone'), sourcesBlock('s', [src('a')])])).join('\n'), /no longer in the Sources block/)
    assert.match((await errors([citing('a')])).join('\n'), /Add a Sources block/)
  })

  it('numbers a Cite by its source’s place in the list, as the editor shows it', () => {
    const body = [citing('b'), sourcesBlock('s', [src('a'), src('b', {title: 'BLE'})])]
    const list = bodySources(body)
    assert.equal(sourceNumber(list, 'b'), 2)
    assert.equal(sourceNumber(list, 'gone'), undefined)
    assert.equal(citeLabel(2), '[2]')
    assert.equal(citeLabel(undefined), '[?]')
    assert.equal(sourceLabel(list[1]!, 2), '2. BLE')
    assert.equal(sourceLabel({_key: 'x', url: 'https://example.com/'}, 3), '3. https://example.com/')
  })
})

describe('Filling a source from its link', () => {
  it('fills only the empty title and publisher', () => {
    const metadata = {title: 'From the page', publisher: 'Example'}
    const paths = (value: Record<string, string> | undefined) => fillPatches(value, metadata, ['title', 'publisher']).map((p) => [p.path.join('.'), p.value])
    assert.deepEqual(paths({url: 'https://example.com/'}), [
      ['title', 'From the page'],
      ['publisher', 'Example'],
    ])
    assert.deepEqual(paths({url: 'https://example.com/', title: 'Mine'}), [['publisher', 'Example']])
    assert.deepEqual(paths({title: 'Mine', publisher: 'Me'}), [])
  })

  it('asks the site, and again while the draft with the URL is not saved yet', async () => {
    const calls: Array<{url: string; body: unknown}> = []
    const answers = [404, 404, 200]
    const fetchImpl = (async (url: URL, init: RequestInit) => {
      calls.push({url: String(url), body: JSON.parse(String(init.body))})
      const status = answers.shift()!
      return status === 200 ? Response.json({title: 'A post', publisher: 'Example', extra: 1}) : Response.json({}, {status})
    }) as typeof fetch
    const result = await requestLinkMetadata({
      url: 'https://example.com/post',
      documentId: 'drafts.blogPost-19',
      dataset: 'staging',
      siteUrl: 'http://localhost:3471',
      fetch: fetchImpl,
      retryDelayMs: 1,
    })
    assert.deepEqual(result, {ok: true, metadata: {title: 'A post', publisher: 'Example'}})
    assert.equal(calls.length, 3)
    assert.equal(calls[0]!.url, 'http://localhost:3471/api/link-metadata')
    assert.deepEqual(calls[0]!.body, {url: 'https://example.com/post', documentId: 'drafts.blogPost-19', dataset: 'staging'})
  })

  it('gives up when the page cannot be read, or the URL never gets saved', async () => {
    const status = (code: number) => (async () => Response.json({}, {status: code})) as unknown as typeof fetch
    const base = {url: 'https://example.com/', documentId: 'd', dataset: 'staging', siteUrl: 'http://localhost:3471', retryDelayMs: 1}
    assert.deepEqual(await requestLinkMetadata({...base, fetch: status(422)}), {ok: false})
    assert.deepEqual(await requestLinkMetadata({...base, fetch: status(404), attempts: 3}), {ok: false})
  })
})
