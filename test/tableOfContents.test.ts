/**
 * The blog post outline (TableOfContents) drawn as a file tree: headings nest by level, the lines
 * branch (├) and close each list with a corner (└), hover and focus fill a heading mint, and a long
 * outline scrolls inside its column. `collapsible` starts with sub-headings hidden behind [+] boxes.
 * Nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { currentHeading, READING_LINE } from '../components/design-system/navigation/currentHeading.ts'
import { outlinePath, outlineTree, type OutlineNode } from '../components/design-system/navigation/outlineTree.ts'
import { TableOfContents } from '../components/design-system/navigation/TableOfContents.tsx'

type Heading = { id: string; title: string; level?: number }

/** The tree as nested ids, e.g. [['a', [['b', []]]]]. */
type Shape = [string, Shape][]
const shape = (nodes: OutlineNode<Heading>[]): Shape => nodes.map(({ heading, children }) => [heading.id, shape(children)])

const h = (id: string, level?: number): Heading => ({ id, title: id, level })

describe('outlineTree', () => {
  it('puts each heading under the nearest heading before it with a lower level', () => {
    const tree = outlineTree([h('intro', 2), h('classic', 3), h('ble', 3), h('deeper', 2), h('profile', 3), h('sources', 2)])
    assert.deepEqual(shape(tree), [
      ['intro', [['classic', []], ['ble', []]]],
      ['deeper', [['profile', []]]],
      ['sources', []],
    ])
  })

  it('does not add depth for skipped levels: h4s and an h3 after an h2 are all its children', () => {
    const tree = outlineTree([h('tldr', 2), h('deep', 2), h('deep-links', 4), h('universal', 4), h('setup', 3)])
    assert.deepEqual(shape(tree), [
      ['tldr', []],
      ['deep', [['deep-links', []], ['universal', []], ['setup', []]]],
    ])
  })

  it('goes three levels deep, and back out more than one level at once', () => {
    const tree = outlineTree([h('a', 2), h('b', 3), h('c', 4), h('d', 2)])
    assert.deepEqual(shape(tree), [['a', [['b', [['c', []]]]]], ['d', []]])
  })

  it('makes a heading with no lower-level heading before it a root, and counts a missing level as 2', () => {
    assert.deepEqual(shape(outlineTree([h('only-h3', 3), h('no-level'), h('h3', 3)])), [
      ['only-h3', []],
      ['no-level', [['h3', []]]],
    ])
    assert.deepEqual(outlineTree([]), [])
  })
})

describe('TableOfContents', () => {
  const render = (headings: Heading[], top?: number, collapsible?: boolean, extra: { followScroll?: boolean; activeId?: string } = {}) =>
    renderToStaticMarkup(createElement(TableOfContents, { headings, top, collapsible, ...extra }))
  const sample = [h('setup', 2), h('hardware', 3), h('wiring', 3), h('app', 2)]

  it('renders nothing for a post without headings', () => {
    assert.equal(render([]), '')
  })

  it('is a nav named "On this page", with "On this page" as the visible root of the tree', () => {
    const markup = render(sample)
    assert.match(markup, /^<nav aria-label="On this page" class="ds-toc">/)
    assert.match(markup, /<div aria-hidden="true" style="[^"]*color:var\(--gray-5\)">On this page<\/div><ul/)
  })

  it('nests a sub-heading’s list inside its heading’s <li>, so the markup has the levels', () => {
    const markup = render(sample)
    const setup = markup.slice(markup.indexOf('href="#setup"'), markup.indexOf('href="#app"'))
    assert.match(setup, /^href="#setup"[^>]*>setup<\/a><ul [^>]*>.*href="#hardware".*href="#wiring".*<\/ul><\/li><li /)
    assert.equal(markup.match(/<ul /g)?.length, 2, 'one list for the top level, one for setup’s sub-headings')
  })

  it('runs each trunk on to the next sibling (├) and stops it at the last heading’s branch (└)', () => {
    const markup = render(sample)
    // In document order: setup, hardware, wiring (last under setup), app (last at the top).
    assert.deepEqual(Array.from(markup.matchAll(/data-toc-trunk="(\w+)"/g), (m) => m[1]), ['through', 'through', 'last', 'last'])
    // The corner's trunk ends 1px below the branch line (12px down), so the two meet.
    assert.match(markup, /data-toc-trunk="last" style="position:absolute;left:0;top:0;height:13px;border-left:1px solid var\(--gray-4\)"/)
    assert.match(markup, /data-toc-trunk="through" style="position:absolute;left:0;top:0;bottom:0;border-left:1px solid var\(--gray-4\)"/)
    assert.match(markup, /class="ds-toc-branch" style="position:absolute;left:0;top:12px;width:14px"/)
  })

  it('links each heading to its id, with no inline color, so the hover and focus rules apply', () => {
    const markup = render(sample)
    for (const id of ['setup', 'hardware', 'wiring', 'app']) {
      assert.match(markup, new RegExp(`<a href="#${id}" class="ds-toc-link" style="(?![^"]*color)[^"]*">${id}</a>`))
    }
  })

  it('fills a hovered or focused heading mint with black text and lights its branch (also for its toggle)', () => {
    const markup = render(sample)
    assert.ok(markup.includes('.ds-toc .ds-toc-link:hover,.ds-toc .ds-toc-link:focus-visible{background-color:var(--primary);color:var(--primary-foreground);outline:none}'))
    assert.ok(markup.includes('.ds-toc-item:has(>.ds-toc-link:hover,>.ds-toc-link:focus-visible,>.ds-toc-toggle:hover,>.ds-toc-toggle:focus-visible)>.ds-toc-branch{border-top-color:var(--mint)}'))
    assert.ok(markup.includes('.ds-toc-branch{border-top:1px solid var(--gray-4);'), 'the branch color is in the stylesheet, not inline, so hover can change it')
  })

  it('sticks at `top` and scrolls inside its column when the outline is taller than the screen', () => {
    assert.match(render(sample), /style="width:300px;box-sizing:border-box;position:sticky;top:100px;max-height:calc\(100vh - 100px\);overflow-y:auto;/)
    assert.match(render(sample, 0), /position:sticky;top:0;max-height:calc\(100vh - 0px\);overflow-y:auto;/)
  })

  it('shows every heading, with no toggles, unless collapsible', () => {
    const markup = render(sample)
    assert.doesNotMatch(markup, /<button/)
    assert.doesNotMatch(markup, /hidden=""/)
  })

  describe('collapsible', () => {
    const markup = render([h('setup', 2), h('hardware', 3), h('wiring', 4), h('app', 2), h('sources', 2)], undefined, true)
    const toggles = Array.from(markup.matchAll(/<button [^>]*>/g), (m) => m[0])

    it('gives a toggle only to headings that have sub-headings, closed to start', () => {
      assert.deepEqual(
        toggles.map((tag) => tag.match(/aria-label="([^"]+)"/)?.[1]),
        ['Sub-headings of setup', 'Sub-headings of hardware'],
      )
      for (const tag of toggles) assert.match(tag, /^<button type="button" class="ds-toc-toggle" aria-expanded="false" aria-controls="[^"]+"/)
    })

    it('hides each closed heading’s sub-list, the one its toggle controls', () => {
      for (const tag of toggles) {
        const controls = tag.match(/aria-controls="([^"]+)"/)![1]!
        assert.ok(markup.includes(`<ul id="${controls}" hidden=""`), `no hidden list with id ${controls}`)
      }
      assert.equal(markup.match(/hidden=""/g)?.length, 2)
    })

    it('draws the toggle as a 9px box with the pixel plus, centered where the branch leaves the trunk', () => {
      assert.match(markup, /class="ds-toc-toggle" [^>]*style="position:absolute;left:-10px;top:0;width:30px;height:25px;[^"]*"><span aria-hidden="true" class="ds-toc-box" style="position:absolute;left:6px;top:8px;width:9px;height:9px;box-sizing:border-box"><svg [^>]*data-pixel-icon="plus" data-fit="5x1"/)
      assert.ok(markup.includes('.ds-toc-toggle:hover>.ds-toc-box,.ds-toc-toggle:focus-visible>.ds-toc-box{border-color:var(--primary);background-color:var(--primary);color:var(--primary-foreground)}'))
    })
  })

  describe('followScroll, reading a sub-heading (activeId)', () => {
    const headings = [h('setup', 2), h('hardware', 3), h('wiring', 4), h('firmware', 3), h('app', 2), h('permissions', 3)]
    const markup = render(headings, undefined, true, { followScroll: true, activeId: 'wiring' })
    const body = (html: string) => html.slice(html.indexOf('</style>'))
    const item = (id: string) => markup.match(new RegExp(`<li class="ds-toc-item"[^>]*>(?:(?!<li ).)*?href="#${id}"`))?.[0] ?? ''

    it('marks the current heading with aria-current, and only it', () => {
      assert.match(markup, /<a href="#wiring" class="ds-toc-link" aria-current="location"/)
      assert.equal(body(markup).match(/aria-current/g)?.length, 1)
    })

    it('marks the sections it sits in, and itself, as the path', () => {
      for (const id of ['setup', 'hardware', 'wiring']) assert.match(item(id), /data-toc-path=""/, id)
      for (const id of ['firmware', 'app', 'permissions']) assert.doesNotMatch(item(id), /data-toc-path/, id)
    })

    it('opens the sections on the path and leaves the others closed', () => {
      const expanded = Object.fromEntries(Array.from(markup.matchAll(/aria-expanded="(\w+)"[^>]*aria-label="Sub-headings of (\w+)"/g), (m) => [m[2], m[1]]))
      assert.deepEqual(expanded, { setup: 'true', hardware: 'true', app: 'false' })
      assert.equal(markup.match(/hidden=""/g)?.length, 1, 'only the app’s list is hidden')
    })

    it('fills the current heading mint, with the path in mint text: same specificity, so the later rule wins', () => {
      const path = markup.indexOf('.ds-toc [data-toc-path]>.ds-toc-link{color:var(--mint)}')
      const current = markup.indexOf('.ds-toc .ds-toc-link[aria-current]{background-color:var(--primary);color:var(--primary-foreground)}')
      const hover = markup.indexOf('.ds-toc .ds-toc-link:hover,.ds-toc .ds-toc-link:focus-visible{')
      assert.ok(path > 0 && path < current && current < hover, 'path, then current, then hover')
      assert.ok(markup.includes('.ds-toc [data-toc-path]>.ds-toc-branch{border-top-color:var(--mint)}'))
    })

    it('marks nothing without followScroll or a current heading', () => {
      assert.doesNotMatch(body(render(headings, undefined, true)), /aria-current|data-toc-path/)
    })
  })
})

describe('outlinePath', () => {
  const tree = outlineTree([h('a', 2), h('b', 3), h('c', 4), h('d', 2)])

  it('lists the ids from the root down to the heading', () => {
    assert.deepEqual(outlinePath(tree, 'c'), ['a', 'b', 'c'])
    assert.deepEqual(outlinePath(tree, 'd'), ['d'])
  })

  it('is empty for no heading or one not in the outline', () => {
    assert.deepEqual(outlinePath(tree, null), [])
    assert.deepEqual(outlinePath(tree, 'missing'), [])
  })
})

describe('currentHeading', () => {
  const at = (tops: number[]) => tops.map((top, i) => ({ id: `h${i}`, top }))
  const window = { line: READING_LINE, viewportHeight: 900, atBottom: false }

  it('is the last heading that has passed the reading line, 140px down', () => {
    assert.equal(READING_LINE, 140)
    assert.equal(currentHeading(at([-800, -200, 300, 900]), window), 'h1')
    assert.equal(currentHeading(at([-800, -200, 140, 900]), window), 'h2', 'on the line counts')
  })

  it('is the heading a link jumped to (100px down), even with the next heading 60px below it', () => {
    assert.equal(currentHeading(at([-300, 100, 160]), window), 'h1')
  })

  it('is null above the first heading', () => {
    assert.equal(currentHeading(at([400, 900]), window), null)
    assert.equal(currentHeading([], window), null)
  })

  it('at the bottom of the page, is the last heading in view', () => {
    assert.equal(currentHeading(at([-500, 300, 700, 1200]), { ...window, atBottom: true }), 'h2')
  })
})
