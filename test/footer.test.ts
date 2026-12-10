/**
 * The site footer: the design system's SiteFooter, which replaced app/components/layout/Footer.tsx
 * in REP-242, rendered to static markup.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { SiteFooter } from '../components/design-system/navigation/SiteFooter.tsx'

type Link = { text: string; attributes: Record<string, string> }

/** Every link in the markup: its text and its attributes. */
function links(markup: string): Link[] {
  return Array.from(markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g), ([, attributes, text]) => ({
    text: text!,
    attributes: Object.fromEntries(Array.from(attributes!.matchAll(/([\w-]+)="([^"]*)"/g), ([, name, value]) => [name!, value!])),
  }))
}

function footerLinks(): Link[] {
  return links(renderToStaticMarkup(createElement(SiteFooter)))
}

describe('Footer', () => {
  it('opens the "clanker" link in a new tab, without giving the new page the opener or the referrer', () => {
    const clanker = footerLinks().find((link) => link.text === 'clanker')
    assert.ok(clanker, 'no "clanker" link in the footer')
    assert.deepEqual(clanker.attributes, {
      href: 'https://claude.com/product/claude-code',
      target: '_blank',
      rel: 'noopener noreferrer',
    })
  })

  it('leaves the other footer links as they were', () => {
    const others = footerLinks().filter((link) => link.text !== 'clanker')
    assert.deepEqual(others, [
      { text: '@cjoshmartin', attributes: { href: 'https://github.com/cjoshmartin', target: '_blank' } },
      { text: 'Next.js', attributes: { href: 'https://nextjs.org/', target: '_blank' } },
      { text: 'Sanity', attributes: { href: 'https://www.sanity.io/', target: '_blank' } },
    ])
  })
})

describe('SiteFooter', () => {
  it("keeps the old footer's text, with the current year", () => {
    const text = renderToStaticMarkup(createElement(SiteFooter)).replace(/<[^>]+>/g, '')
    assert.equal(text, `Handmade by a clanker and @cjoshmartin, with Next.js and Sanity (©${new Date().getFullYear()})`)
  })

  it('strikes through "Hand"', () => {
    assert.match(renderToStaticMarkup(createElement(SiteFooter)), /<s>Hand<\/s>made by a /)
  })

  it('is the footer app/layout.tsx renders', () => {
    const layout = readFileSync(join(import.meta.dirname, '../app/layout.tsx'), 'utf8')
    assert.match(layout, /\{showsSiteFooter\(pathname\) && <SiteFooter \/>\}/)
  })
})
