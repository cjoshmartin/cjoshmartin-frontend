/**
 * SOURCES (docs/sources-spec.md): the site reads a source link's title and publisher for the
 * Studio. Only for a URL saved in the document's Sources block, and only from public web pages.
 * Nothing here goes to the network: fetch and DNS are fakes.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { createLinkMetadataHandlers, isStudioOrigin, publishedId, type LinkLookup } from '../app/api/link-metadata/handler.ts'
import {
  fetchableUrl,
  fetchLinkMetadata,
  isPublicAddress,
  LinkMetadataError,
  MAX_BYTES,
  parseLinkMetadata,
} from '../lib/linkMetadata.ts'

describe('parseLinkMetadata', () => {
  it('takes og:title and og:site_name, in any attribute order and quoting', () => {
    const html = `<html><head><title>Ignored</title>
      <meta content="Topology options" property="og:title">
      <meta property='og:site_name' content='Bluetooth SIG' />
      </head>`
    assert.deepEqual(parseLinkMetadata(html), { title: 'Topology options', publisher: 'Bluetooth SIG' })
  })

  it('falls back to twitter:title, then <title>, and to application-name for the publisher', () => {
    assert.deepEqual(parseLinkMetadata('<meta name="twitter:title" content="From Twitter"><title>Tag</title>'), { title: 'From Twitter' })
    assert.deepEqual(parseLinkMetadata('<title>\n  Just the  tag \n</title><meta name="application-name" content="Docs">'), {
      title: 'Just the tag',
      publisher: 'Docs',
    })
    assert.deepEqual(parseLinkMetadata('<p>no head</p>'), {})
  })

  it('decodes character references', () => {
    assert.deepEqual(parseLinkMetadata('<meta property="og:title" content="Tom &amp; Jerry&#39;s &#x2014; &quot;guide&quot;">'), {
      title: 'Tom & Jerry\'s — "guide"',
    })
  })

  it("drops the site's name from the title, before or after it", () => {
    const page = (title: string, site: string) => `<meta property="og:title" content="${title}"><meta property="og:site_name" content="${site}">`
    assert.equal(parseLinkMetadata(page('Deep linking | React Navigation', 'React Navigation')).title, 'Deep linking')
    assert.equal(parseLinkMetadata(page('GitHub - dotintent/react-native-ble-plx', 'GitHub')).title, 'dotintent/react-native-ble-plx')
    // Only the name itself: a title that is just the site's name stays.
    assert.equal(parseLinkMetadata(page('GitHub', 'GitHub')).title, 'GitHub')
  })

  it('without a site name, takes the last " | " part of the title as the publisher', () => {
    assert.deepEqual(parseLinkMetadata('<title>Characteristics | Bluetooth LE | Silicon Labs</title>'), {
      title: 'Characteristics | Bluetooth LE',
      publisher: 'Silicon Labs',
    })
  })

  it('cuts very long titles at a word', () => {
    const title = parseLinkMetadata(`<title>${'word '.repeat(100)}</title>`).title!
    assert.ok(title.length <= 201, String(title.length))
    assert.ok(title.endsWith('word…'))
  })
})

describe('Which links the site reads', () => {
  it('only public addresses', () => {
    for (const address of ['93.184.215.14', '140.82.112.3', '2606:4700::6810:84e5', '::ffff:93.184.215.14']) {
      assert.equal(isPublicAddress(address), true, address)
    }
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '192.168.1.1',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '::1',
      '::',
      'fd00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:10.0.0.1',
      'not-an-ip',
    ]) {
      assert.equal(isPublicAddress(address), false, address)
    }
  })

  it('only http and https on the default port, without a user name', () => {
    assert.ok(fetchableUrl('https://example.com/a?b#c'))
    assert.ok(fetchableUrl('http://example.com'))
    for (const url of ['ftp://example.com', 'file:///etc/passwd', 'https://example.com:8443/', 'https://user:pw@example.com/', 'javascript:alert(1)', 'nope']) {
      assert.equal(fetchableUrl(url), null, url)
    }
  })
})

const html = (body: string, headers: Record<string, string> = {}) =>
  new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...headers } })
const redirect = (location: string) => new Response(null, { status: 301, headers: { location } })

describe('fetchLinkMetadata', () => {
  const PUBLIC = async () => ['93.184.215.14']

  it('reads the title and publisher of a public page', async () => {
    const seen: string[] = []
    const metadata = await fetchLinkMetadata('https://example.com/post', {
      lookup: PUBLIC,
      fetch: (async (url: URL) => {
        seen.push(String(url))
        return html('<head><meta property="og:title" content="A post"><meta property="og:site_name" content="Example"></head>')
      }) as typeof fetch,
    })
    assert.deepEqual(metadata, { title: 'A post', publisher: 'Example' })
    assert.deepEqual(seen, ['https://example.com/post'])
  })

  it('refuses a host with any non-public address, before fetching', async () => {
    let fetched = false
    const fetchImpl = (async () => ((fetched = true), html(''))) as unknown as typeof fetch
    await assert.rejects(fetchLinkMetadata('http://internal.example/', { lookup: async () => ['93.184.215.14', '10.0.0.5'], fetch: fetchImpl }), LinkMetadataError)
    await assert.rejects(fetchLinkMetadata('http://127.0.0.1/', { lookup: PUBLIC, fetch: fetchImpl }), LinkMetadataError)
    await assert.rejects(fetchLinkMetadata('http://[::1]/', { lookup: PUBLIC, fetch: fetchImpl }), LinkMetadataError)
    await assert.rejects(fetchLinkMetadata('http://gone.example/', { lookup: async () => [], fetch: fetchImpl }), LinkMetadataError)
    assert.equal(fetched, false)
  })

  it('checks every redirect again, and follows at most 3', async () => {
    const lookup = async (host: string) => (host === 'metadata.internal' ? ['169.254.169.254'] : ['93.184.215.14'])
    const toPrivate = (async (url: URL) => (url.hostname === 'example.com' ? redirect('http://metadata.internal/latest') : html('<title>secret</title>'))) as typeof fetch
    await assert.rejects(fetchLinkMetadata('https://example.com/', { lookup, fetch: toPrivate }), /not a public address/)

    const toPort = (async () => redirect('http://example.com:8080/')) as unknown as typeof fetch
    await assert.rejects(fetchLinkMetadata('https://example.com/', { lookup, fetch: toPort }), /default port/)

    let hops = 0
    const loop = (async () => (hops++, redirect('/again'))) as unknown as typeof fetch
    await assert.rejects(fetchLinkMetadata('https://example.com/', { lookup, fetch: loop }), /Too many redirects/)
    assert.equal(hops, 4)

    const relative = (async (url: URL) => (url.pathname === '/old' ? redirect('/new') : html('<title>New page</title>'))) as typeof fetch
    assert.deepEqual(await fetchLinkMetadata('https://example.com/old', { lookup, fetch: relative }), { title: 'New page' })
  })

  it('gives nothing for a page that is not HTML, and fails on an error status', async () => {
    const pdf = (async () => new Response('%PDF', { headers: { 'content-type': 'application/pdf' } })) as unknown as typeof fetch
    assert.deepEqual(await fetchLinkMetadata('https://example.com/a.pdf', { lookup: PUBLIC, fetch: pdf }), {})
    const forbidden = (async () => new Response('no', { status: 403, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch
    await assert.rejects(fetchLinkMetadata('https://example.com/', { lookup: PUBLIC, fetch: forbidden }), /answered 403/)
  })

  it(`reads no more than ${MAX_BYTES / 1024} KB of a page`, async () => {
    let pulled = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 64 * 1024
        controller.enqueue(new TextEncoder().encode('<!-- '.padEnd(64 * 1024, 'x')))
      },
    })
    const fetchImpl = (async () => new Response(endless, { headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch
    assert.deepEqual(await fetchLinkMetadata('https://example.com/', { lookup: PUBLIC, fetch: fetchImpl }), {})
    assert.ok(pulled <= MAX_BYTES + 128 * 1024, String(pulled))
  })
})

describe('POST /api/link-metadata', () => {
  const STUDIO_URL = 'https://cjoshmartin.sanity.studio'
  const post = (body: unknown, origin = 'http://localhost:3334') =>
    new Request('http://localhost/api/link-metadata', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) })
  const VALID = { url: 'https://example.com/post', documentId: 'drafts.blogPost-19', dataset: 'staging' }

  function handlers(saved: boolean, fetchMetadata = async () => ({ title: 'A post', publisher: 'Example' })) {
    const lookups: LinkLookup[] = []
    const fetched: string[] = []
    const { POST, OPTIONS } = createLinkMetadataHandlers({
      studioUrl: STUDIO_URL,
      hasLink: async (lookup) => (lookups.push(lookup), saved),
      fetchMetadata: async (url) => (fetched.push(url), fetchMetadata()),
    })
    return { POST, OPTIONS, lookups, fetched }
  }

  it('reads a URL saved in a Sources block or Link list of the published document, the draft or a release version', async () => {
    const { POST, lookups, fetched } = handlers(true)
    const response = await POST(post(VALID))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { title: 'A post', publisher: 'Example' })
    assert.deepEqual(lookups, [{ url: VALID.url, documentId: 'blogPost-19', dataset: 'staging' }])
    assert.deepEqual(fetched, [VALID.url])
    assert.equal(publishedId('versions.rAbc123.blogPost-19'), 'blogPost-19')
    assert.equal(publishedId('blogPost-19'), 'blogPost-19')
  })

  it('fetches nothing for a URL that is not saved in the document', async () => {
    const { POST, fetched } = handlers(false)
    const response = await POST(post(VALID))
    assert.equal(response.status, 404)
    assert.deepEqual(await response.json(), { error: 'not-in-document' })
    assert.deepEqual(fetched, [])
  })

  it('refuses malformed requests and other datasets before looking anything up', async () => {
    const { POST, lookups } = handlers(true)
    for (const body of [
      null,
      { ...VALID, dataset: 'secret' },
      { ...VALID, documentId: '*' },
      { ...VALID, documentId: 'a.b.c' },
      { ...VALID, url: 42 },
      { ...VALID, url: 'https://example.com/'.padEnd(3000, 'x') },
    ]) {
      assert.equal((await POST(post(body))).status, 400, JSON.stringify(body)?.slice(0, 80))
    }
    assert.deepEqual(lookups, [])
  })

  it('answers 422 when the page cannot be read', async () => {
    const { POST } = handlers(true, async () => {
      throw new LinkMetadataError('nope')
    })
    const response = await POST(post(VALID))
    assert.equal(response.status, 422)
    assert.deepEqual(await response.json(), { error: 'unreadable' })
  })

  it('lets only the Studio read the answer (CORS)', async () => {
    const { POST, OPTIONS } = handlers(true)
    for (const origin of ['http://localhost:3334', 'https://cjoshmartin.sanity.studio', 'https://other.sanity.studio']) {
      assert.equal((await POST(post(VALID, origin))).headers.get('access-control-allow-origin'), origin)
      assert.equal(isStudioOrigin(origin, STUDIO_URL), true)
    }
    for (const origin of ['https://evil.example', 'http://sanity.studio.evil.example', 'https://localhost.evil.example']) {
      assert.equal((await POST(post(VALID, origin))).headers.get('access-control-allow-origin'), null, origin)
    }
    const preflight = OPTIONS(new Request('http://localhost/api/link-metadata', { method: 'OPTIONS', headers: { origin: 'http://localhost:3334' } }))
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers.get('access-control-allow-methods'), 'POST, OPTIONS')
  })
})
