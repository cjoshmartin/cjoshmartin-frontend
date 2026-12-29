/**
 * LINKLIST (docs/link-list-spec.md): a Link list block in a blog post or project body renders as
 * the design system's LinkList. Sample bodies only; nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { vercelStegaCombine } from '@vercel/stega'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import './support/sanityEnv.ts'

import { linkListItems, RichText } from '../components/design-system/content/RichText.tsx'

type Body = Parameters<typeof RichText>[0]['value']
const render = (body: unknown[]) => renderToStaticMarkup(createElement(RichText, { value: body as Body }))
const link = (_key: string, title: string | undefined, url: string | undefined) => ({ _type: 'linkListItem', _key, title, url })
const linkList = (links: unknown[], label?: string) => ({ _type: 'linkList', _key: 'll', ...(label ? { label } : {}), links })

describe('Link list block', () => {
  it('renders LinkList: the label, and per link the arrow-right pixel icon, the title as the link and the short URL under it', () => {
    const html = render([
      linkList(
        [
          link('a', 'Mobile code', 'https://github.com/cjoshmartin/pokemon-mobile/tree/main'),
          link('b', 'app.json scheme', 'https://github.com/cjoshmartin/pokemon-mobile/blob/951183d/app.json#L10'),
          link('c', 'Configuring links', 'https://reactnavigation.org/docs/configuring-links'),
        ],
        'Code',
      ),
    ])
    assert.match(html, />Code<\/div>/)
    const rows = Array.from(html.matchAll(/<li><a href="([^"]+)" target="_blank" rel="noopener noreferrer"[\s\S]*?<\/li>/g))
    assert.deepEqual(
      rows.map((m) => m[1]),
      [
        'https://github.com/cjoshmartin/pokemon-mobile/tree/main',
        'https://github.com/cjoshmartin/pokemon-mobile/blob/951183d/app.json#L10',
        'https://reactnavigation.org/docs/configuring-links',
      ],
    )
    // The marker is the design system's arrow-right pixel icon, not a "→" character.
    for (const [row] of rows) assert.match(row, /<span aria-hidden="true" style="color:var\(--mint\)[^"]*"><svg [^>]*data-pixel-icon="arrow-right"/)
    assert.doesNotMatch(html, /→/)
    assert.match(rows[0]![0], /data-pixel-icon="arrow-right"[\s\S]*Mobile code[\s\S]*github\.com\/cjoshmartin\/pokemon-mobile</)
    assert.match(rows[1]![0], /github\.com\/cjoshmartin\/pokemon-mobile · app\.json#L10/)
    assert.match(rows[2]![0], /reactnavigation\.org\/docs\/configuring-links/)
  })

  it('has no label without one, leaves out links missing a title or URL, and renders nothing with none left', () => {
    const html = render([linkList([link('a', 'Deep linking', 'https://reactnavigation.org/docs/deep-linking/'), link('b', undefined, 'https://x.example/')])])
    assert.equal((html.match(/<li>/g) ?? []).length, 1)
    // LinkList's label is the only div before its list.
    assert.match(html, /^<div><div style="[^"]*"><ul/)
    assert.equal(render([linkList([link('a', 'No URL', undefined)])]), '<div></div>')
  })

  it('keeps stega in the title (Visual Editing) and cleans it from the URL', () => {
    const encoded = (text: string) => vercelStegaCombine(text, { origin: 'sanity.io', href: '/studio' })
    const [item] = linkListItems(linkList([link('a', encoded('iOS Universal Links'), encoded('https://docs.expo.dev/linking/ios-universal-links/'))]) as never)
    assert.equal(item!.url, 'https://docs.expo.dev/linking/ios-universal-links/')
    assert.notEqual(item!.title, 'iOS Universal Links')
    assert.match(render([linkList([link('a', 'Guide', encoded('https://docs.expo.dev/linking/'))])]), /href="https:\/\/docs\.expo\.dev\/linking\/"[\s\S]*docs\.expo\.dev\/linking</)
  })
})
