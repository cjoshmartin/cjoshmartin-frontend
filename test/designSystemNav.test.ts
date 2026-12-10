/*
 * The left nav of /design-system (REP-278): the link of the section on screen is active.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { ACTIVE_LINE, activeSectionId } from '../app/design-system/activeSection.ts'
import { SectionNav } from '../app/design-system/SectionNav.tsx'

const ROOT = join(import.meta.dirname, '..')

describe('the design system nav active section', () => {
  // Tops of three sections, in page order, as getBoundingClientRect() reports them.
  const at = (...tops: number[]) => tops.map((top, i) => ({ id: ['colors', 'type', 'spacing'][i], top }))

  it('is the last section whose top has reached the line', () => {
    assert.equal(activeSectionId(at(-900, 24, 700)), 'type')
    assert.equal(activeSectionId(at(-900, ACTIVE_LINE, 700)), 'type')
    assert.equal(activeSectionId(at(-900, ACTIVE_LINE + 1, 700)), 'colors')
    assert.equal(activeSectionId(at(-2000, -900, 40)), 'spacing')
  })

  it('is the first section above the first one', () => {
    assert.equal(activeSectionId(at(400, 1200, 2000)), 'colors')
  })

  it('is the last section at the bottom of the page, even when it never reaches the line', () => {
    assert.equal(activeSectionId(at(-2000, -400, 500), { atBottom: true }), 'spacing')
    assert.equal(activeSectionId(at(-2000, -400, 500)), 'type')
  })

  it('is nothing when there are no sections', () => {
    assert.equal(activeSectionId([]), undefined)
  })
})

describe('the design system nav', () => {
  const groups = [
    { title: 'Foundations', sections: [{ id: 'colors', title: 'Colors' }, { id: 'type', title: 'Type' }] },
    { title: 'Components', sections: [{ id: 'media', title: 'Media' }] },
  ]
  const current = (markup: string) => Array.from(markup.matchAll(/<a [^>]*aria-current="location"[^>]*>([^<]*)<\/a>/g)).map((m) => m[1])

  it('marks exactly one link, the first section by default, with aria-current="location"', () => {
    assert.deepEqual(current(renderToStaticMarkup(createElement(SectionNav, { groups }))), ['Colors'])
    assert.deepEqual(current(renderToStaticMarkup(createElement(SectionNav, { groups, initialActive: 'media' }))), ['Media'])
  })

  it('links every section', () => {
    const markup = renderToStaticMarkup(createElement(SectionNav, { groups }))
    for (const id of ['colors', 'type', 'media']) assert.match(markup, new RegExp(`href="#${id}"`))
  })

  it('draws the active link as a mint block with black text', () => {
    const css = readFileSync(join(ROOT, 'app/design-system/designSystem.module.css'), 'utf8')
    const rule = css.match(/\.sidebar \.link\[aria-current='location'\]\s*\{([^}]*)\}/)
    assert.ok(rule, 'no rule for the active link')
    assert.match(rule[1], /background:\s*var\(--mint\)/)
    assert.match(rule[1], /color:\s*#000/)
    assert.ok(css.indexOf(rule[0]) > css.indexOf('.sidebar .link:hover'), 'the active rule must come after :hover')
  })
})
