/**
 * SOURCES (docs/sources-spec.md): a Sources block in a blog post or project body renders as the
 * design system's Sources list, and each Cite in the text as a [n] that links to its source. Sample
 * bodies only; nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { vercelStegaCombine } from '@vercel/stega'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import './support/sanityEnv.ts'

import { citations, RichText } from '../components/design-system/content/RichText.tsx'
import { getHeadings } from '../lib/portableText.ts'

type Body = Parameters<typeof RichText>[0]['value']

const span = (_key: string, text: string) => ({ _type: 'span', _key, text, marks: [] })
const cite = (_key: string, source: string) => ({ _type: 'cite', _key, source })
const paragraph = (_key: string, children: unknown[]) => ({ _type: 'block', _key, style: 'normal', markDefs: [], children })
const heading = (_key: string, text: string) => ({ _type: 'block', _key, style: 'h2', markDefs: [], children: [span(`${_key}s`, text)] })
const source = (_key: string, title: string, url: string, extra: Record<string, unknown> = {}) => ({ _type: 'source', _key, title, url, ...extra })
const sourcesBlock = (_key: string, items: unknown[]) => ({ _type: 'sources', _key, sources: items })

const SOURCES = sourcesBlock('src', [
  source('a', 'Topology options', 'https://www.bluetooth.com/learn-about-bluetooth/topology-options/', { publisher: 'Bluetooth SIG', note: 'point-to-point' }),
  source('b', 'react-native-ble-plx', 'https://github.com/dotintent/react-native-ble-plx'),
  source('c', 'Never cited', 'https://example.com/'),
])
const BODY = [
  paragraph('p1', [span('t1', 'Point to point'), cite('c1', 'b'), span('t2', ' and more'), cite('c2', 'a')]),
  paragraph('p2', [span('t3', 'Again'), cite('c3', 'b')]),
  SOURCES,
]

const render = (body: unknown[]) => renderToStaticMarkup(createElement(RichText, { value: body as Body }))

describe('Sources block', () => {
  it('renders the Sources list, numbered in list order, with publisher, note and domain', () => {
    const html = render(BODY)
    assert.match(html, /<section id="sources" aria-labelledby="sources-title"/)
    assert.match(html, /<h2 id="sources-title"[^>]*><a href="#sources"[^>]*>Sources<\/a><\/h2>/)
    const rows = Array.from(html.matchAll(/<li id="source-(\d)"[\s\S]*?<\/li>/g)).map((m) => m[0])
    assert.equal(rows.length, 3)
    assert.match(rows[0]!, /\[01\][\s\S]*href="https:\/\/www\.bluetooth\.com\/learn-about-bluetooth\/topology-options\/"[\s\S]*Topology options/)
    assert.match(rows[0]!, /Bluetooth SIG · point-to-point/)
    assert.match(rows[0]!, />bluetooth\.com</)
    assert.match(rows[1]!, /\[02\][\s\S]*react-native-ble-plx/)
    assert.match(rows[2]!, /\[03\][\s\S]*Never cited/)
  })

  it('renders each Cite as a [n] linking to its source; only the first of a source is the "↩ back" target', () => {
    const html = render(BODY)
    const cites = Array.from(html.matchAll(/<sup[^>]*><a( id="([^"]+)")? href="#source-(\d)"[^>]*>\[(\d)\]<\/a><\/sup>/g)).map((m) => ({ id: m[2], n: m[4] }))
    assert.deepEqual(cites, [
      { id: 'cite-2', n: '2' },
      { id: 'cite-1', n: '1' },
      { id: undefined, n: '2' },
    ])
    // Sources 1 and 2 are cited, so they link back; 3 isn't.
    assert.equal((html.match(/href="#cite-1"/g) ?? []).length, 1)
    assert.equal((html.match(/href="#cite-2"/g) ?? []).length, 1)
    assert.doesNotMatch(html, /href="#cite-3"/)
  })

  it('leaves out a Cite that points at no source, and a Sources block with no sources', () => {
    assert.doesNotMatch(render([paragraph('p', [span('t', 'Text'), cite('x', 'gone')]), SOURCES]), /\[\?\]|href="#source-\d"[^>]*>\[/)
    assert.equal(render([sourcesBlock('empty', [])]), '<div></div>')
  })

  it('is in the outline as an h2 "Sources", with an id that a heading of its own name keeps', () => {
    const body = [heading('h', 'Intro'), ...BODY]
    assert.deepEqual(
      getHeadings(body as never).map(({ id, title, level }) => ({ id, title, level })),
      [
        { id: 'intro', title: 'Intro', level: 2 },
        { id: 'sources', title: 'Sources', level: 2 },
      ],
    )
    // The BLE post's own "Sources" heading came first: the block gets sources-2, and links to it.
    const html = render([heading('old', 'Sources'), ...BODY])
    assert.match(html, /<h2 id="sources"/)
    assert.match(html, /<section id="sources-2"/)
  })

  it('keeps stega in the text (Visual Editing) and cleans it from link targets and keys', () => {
    const encoded = (text: string) => vercelStegaCombine(text, { origin: 'sanity.io', href: '/studio' })
    const body = [
      paragraph('p', [span('t', 'Text'), cite('c', encoded('a'))]),
      sourcesBlock('src', [source('a', encoded('Title'), encoded('https://example.com/page'))]),
    ]
    const result = citations(body as never)
    assert.equal(result.items[0]!.url, 'https://example.com/page')
    assert.notEqual(result.items[0]!.title, 'Title')
    const html = render(body)
    assert.match(html, /href="https:\/\/example\.com\/page"/)
    assert.match(html, /href="#source-1"[^>]*>\[1\]/)
  })
})
