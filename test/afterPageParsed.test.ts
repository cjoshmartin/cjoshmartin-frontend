/**
 * Draft Mode: Visual Editing starts only after the browser has parsed the page.
 *
 * Its overlay rescans the whole page for edit markers on every change. Started while a long post
 * was still streaming in, it rescanned hundreds of times and kept the browser busy for 20 s+, so
 * the Studio's Presentation tool showed "Could not connect to the preview".
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { AfterPageParsed, pageParsed } from '../app/components/AfterPageParsed/AfterPageParsed.tsx'

describe('AfterPageParsed', () => {
  it('counts the page as parsed once DOMContentLoaded has fired', () => {
    assert.equal(pageParsed('loading'), false)
    assert.equal(pageParsed('interactive'), true)
    assert.equal(pageParsed('complete'), true)
  })

  it('renders nothing in the server HTML, so its children start in the browser', () => {
    const html = renderToStaticMarkup(
      createElement(AfterPageParsed, null, createElement('p', null, 'overlay')),
    )
    assert.equal(html, '')
  })

  it('wraps Visual Editing in the root layout', () => {
    const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
    assert.match(layout, /<AfterPageParsed>\s*<VisualEditing\s*\/>\s*<\/AfterPageParsed>/)
    assert.equal(
      layout.match(/<VisualEditing\b/g)?.length,
      1,
      'VisualEditing is rendered only inside AfterPageParsed',
    )
  })
})
