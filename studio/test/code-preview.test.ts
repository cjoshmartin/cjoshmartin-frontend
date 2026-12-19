/**
 * Code blocks in the body are highlighted as the site shows them (REP-240 follow-up): the same
 * Prism highlighter and phosphor theme as the site's CodeBlock, with the site's colors.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {describe, it} from 'node:test'

import {ThemeProvider} from '@sanity/ui'
import {createElement, type ReactNode} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import type {ArraySchemaType, PreviewProps} from 'sanity'

import {CODE_TOKENS, CodePreview, PHOSPHOR_PRISM_STYLE} from '../components/CodePreview'
import {blockContent} from '../schemaTypes/objects/block-content'
import {studioTheme} from '../theme/theme'

/**
 * The site's CodeBlock, loaded when the test runs. A static import would make the Studio's type
 * check read the site's file against the Studio's React types.
 */
const SITE_CODE_BLOCK = new URL('../../components/design-system/content/CodeBlock.tsx', import.meta.url).href

async function siteStyle(): Promise<Record<string, unknown>> {
  const site = (await import(SITE_CODE_BLOCK)) as {PHOSPHOR_PRISM_STYLE: Record<string, unknown>}
  return site.PHOSPHOR_PRISM_STYLE
}

const tokensCss = readFileSync(
  new URL('../../components/design-system/tokens.css', import.meta.url),
  'utf8',
)

/** A token's value in the site's tokens.css, following `var(--other)` to its color. */
function siteToken(name: string): string | undefined {
  const value = new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'm').exec(tokensCss)?.[1].trim()
  const alias = value && /^var\((--[\w-]+)\)$/.exec(value)?.[1]
  return alias ? siteToken(alias) : value
}

function preview(selection: Record<string, unknown>, layout?: string): string {
  const props = {
    selection,
    layout,
    renderDefault: () => createElement('span', null, 'Sanity default'),
  } as unknown as PreviewProps
  const node: ReactNode = createElement(CodePreview, props)
  return renderToStaticMarkup(createElement(ThemeProvider, {theme: studioTheme('production')}, node))
}

describe('code preview in the body', () => {
  it("uses the site's phosphor theme, token for token", async () => {
    assert.deepEqual(PHOSPHOR_PRISM_STYLE, await siteStyle())
  })

  it("sets the site's code colors on the preview", () => {
    for (const [name, value] of Object.entries(CODE_TOKENS)) {
      if (name === '--font-mono') continue
      assert.equal(value, siteToken(name), name)
    }
  })

  it('highlights the code as the site does, with line numbers', () => {
    const html = preview({code: 'const answer = 42\n', language: 'javascript', filename: 'answer.js'})
    // Keyword, number and the line number, in the site's colors.
    assert.match(html, /<span class="token token" style="color:var\(--code-keyword\)">const<\/span>/)
    assert.match(html, /<span class="token token" style="color:var\(--code-number\)">42<\/span>/)
    assert.match(html, /class="react-syntax-highlighter-line-number" style="[^"]*color:var\(--code-line-number\)[^"]*">1<\/span>/)
    // The site's tokens are set on the preview, and the file name and language show.
    assert.match(html, /--code-keyword:#85ffa7/)
    assert.match(html, /answer\.js/)
    assert.match(html, />javascript</)
  })

  it("leaves inline code chips to Sanity's own preview", () => {
    assert.equal(preview({code: 'x'}, 'inline'), '<span>Sanity default</span>')
  })

  it("is the body's code block preview", () => {
    const members = (blockContent as unknown as ArraySchemaType).of as unknown as Array<{
      type: string
      components?: {preview?: unknown}
    }>
    const code = members.find((member) => member.type === 'code')
    assert.equal(code?.components?.preview, CodePreview)
  })
})
