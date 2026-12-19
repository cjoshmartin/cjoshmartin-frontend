/**
 * The editors' stylesheet (theme/editor-css.ts) targets Sanity's markup, which has no stable API.
 * These tests read the installed Sanity and @sanity/ui code and fail when an update renames a
 * hook the stylesheet relies on, so the new look can't quietly disappear.
 */
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, it} from 'node:test'

import {BOXED_FIELDS, editorCss, SANITY_HOOKS} from '../theme/editor-css'
import {studioCss} from '../theme/install'

function readCode(directory: string): string {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.js'))
    .map((name) => readFileSync(join(directory, name), 'utf8'))
    .join('\n')
}

const code = [
  readCode(join(import.meta.dirname, '../node_modules/sanity/lib')),
  readCode(join(import.meta.dirname, '../node_modules/@sanity/ui/dist')),
].join('\n')

const css = editorCss()

describe('editor stylesheet', () => {
  it("relies only on test ids that Sanity's code still sets", () => {
    for (const hook of Object.values(SANITY_HOOKS)) {
      // A whole id ("document-pane") or the start of a template (`group-tab-${name}`).
      const found =
        code.includes(`"${hook}"`) || code.includes(`'${hook}'`) || code.includes(`\`${hook}\${`)
      assert.ok(found, `Sanity no longer has "${hook}" in its markup`)
    }
  })

  it("relies only on data-ui names that Sanity's code still sets", () => {
    const names = new Set([...css.matchAll(/data-ui="([^"]+)"/g)].map((match) => match[1]))
    assert.ok(names.size > 5, 'expected the stylesheet to use data-ui names')
    for (const name of names) {
      assert.ok(
        code.includes(`"data-ui": "${name}"`) || code.includes(`data-ui='${name}'`),
        `Sanity no longer sets data-ui="${name}"`,
      )
    }
  })

  it('lets the form and the body fill the pane instead of stopping at 640px', () => {
    assert.match(
      css,
      /\[data-testid="document-panel-scroller"\] > div \{\s*margin-left: 0 !important;\s*max-width: none !important;/,
    )
    // The body's paragraphs and blocks fill the field too.
    assert.match(
      css,
      /\[data-testid="pt-editor"\] \[data-pt-editor\] > \[data-pt-block\] \{\s*max-width: none !important;/,
    )
    // Sanity still caps them with these attributes (so the rule still applies).
    assert.ok(code.includes('& > [data-pt-block]{position:relative;margin:0 auto;max-width:'))
    assert.ok(code.includes('& [data-pt-editor]{'))
  })

  it('draws inline code as the site does', () => {
    const rule = /\[data-testid="pt-editor"\] \[data-mark="code"\] \{([^}]*)\}/.exec(css)?.[1] ?? ''
    assert.match(rule, /padding: 0\.1em 0\.35em;/)
    assert.match(rule, /background: #1a1a1a !important;/, "the site's --code-bg")
    assert.match(rule, /border: 1px solid #2b2b2b;/, "the site's --code-border")
    assert.match(rule, /color: #d4d4d4 !important;/, "the site's --code-fg")
    // Sanity still marks inline code this way.
    assert.ok(code.includes("&[data-mark='code']"))
    assert.ok(code.includes('"data-mark": decorator'))
    // The site's inline code uses the same tokens and padding.
    const site = readFileSync(
      join(import.meta.dirname, '../../components/design-system/content/CodeBlock.tsx'),
      'utf8',
    )
    const inline = /INLINE_CODE_STYLE: CSSProperties = \{([^}]*)\}/.exec(site)?.[1] ?? ''
    assert.match(inline, /padding: '0\.1em 0\.35em'/)
    assert.match(inline, /backgroundColor: 'var\(--code-bg\)'/)
    assert.match(inline, /border: '1px solid var\(--code-border\)'/)
    assert.match(inline, /color: 'var\(--code-fg\)'/)
  })

  it('styles the parts of the design', () => {
    // Title in the pixel font, cut after three lines.
    assert.match(css, /document-panel-document-title[\s\S]*Silkscreen/)
    assert.match(css, /-webkit-line-clamp: 3/)
    // Tabs: the active one in the accent, the tab icons hidden.
    assert.match(css, /\[aria-selected="true"\] \{\s*--card-fg-color: var\(--studio-accent\)/)
    // First and last name: two columns, one on phones.
    assert.match(css, /fieldset-name"\] > :first-child \{\s*position: absolute/)
    assert.match(css, /max-width: 599\.98px[\s\S]*grid-template-columns: minmax\(0, 1fr\)/)
    // SEO and Migration as boxes with their title in the border.
    for (const field of BOXED_FIELDS) {
      assert.match(css, new RegExp(`\\[data-testid="field-${field}"\\][^{]*\\{[^}]*border: 1px solid`))
    }
    assert.match(css, /content: 'No document selected'/)
    assert.match(css, /presentation-root"\] iframe/)
  })

  it('is part of the Studio stylesheet', () => {
    assert.ok(studioCss().includes(css))
  })
})
