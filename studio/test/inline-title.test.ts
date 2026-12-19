/**
 * The document title is edited at the top of the editor instead of in a Title field (REP-240
 * follow-up): the rules, which document types get it, and its look. The component itself is
 * tested in a real DOM in inline-title-dom.test.ts.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {describe, it} from 'node:test'

import type {ObjectMember, ValidationMarker} from 'sanity'

import {
  cleanTitle,
  hasInlineTitle,
  titleMarkers,
  titlePatch,
  withoutTitleField,
} from '../lib/inline-title.ts'

const require = createRequire(import.meta.url)

const field = (name: string) =>
  ({
    kind: 'field',
    name,
    key: `field-${name}`,
    field: {readOnly: false, validation: []},
  }) as unknown as ObjectMember
/** A patch without Sanity's hidden marker on it. */
const plain = (patch: unknown) => JSON.parse(JSON.stringify(patch)) as unknown
const marker = (path: string[], message: string, level: 'error' | 'warning' = 'error') =>
  ({path, message, level}) as ValidationMarker

describe('inline title rules', () => {
  it('is for documents with a title field holding text', () => {
    const text = {jsonType: 'string'}
    assert.equal(hasInlineTitle({fields: [{name: 'title', type: text}]}), true)
    assert.equal(hasInlineTitle({fields: [{name: 'name', type: text}]}), false)
    assert.equal(hasInlineTitle({fields: [{name: 'title', type: {jsonType: 'object'}}]}), false)
    assert.equal(hasInlineTitle({}), false)
  })

  it('takes only the Title field out of the form', () => {
    const members = [field('title'), field('slug'), field('seo')]
    assert.deepEqual(
      withoutTitleField(members).map((member) => (member.kind === 'field' ? member.name : '')),
      ['slug', 'seo'],
    )
  })

  it('keeps a title on one line', () => {
    assert.equal(cleanTitle('Line one\nline two'), 'Line one line two')
    assert.equal(cleanTitle('A \r\n  B'), 'A B')
    assert.equal(cleanTitle('Trailing space '), 'Trailing space ', 'typing a space is kept')
  })

  it('sets the title, and removes it when emptied', () => {
    assert.deepEqual(plain(titlePatch('Hello')), {type: 'set', path: ['title'], value: 'Hello'})
    assert.deepEqual(plain(titlePatch('a\nb')), {type: 'set', path: ['title'], value: 'a b'})
    assert.deepEqual(plain(titlePatch('')), {type: 'unset', path: ['title']})
  })

  it("shows the title's own validation, not its neighbours'", () => {
    const required = marker(['title'], 'Required')
    assert.deepEqual(
      titleMarkers([required, marker(['seo', 'title'], 'Too long'), marker(['slug'], 'Required')]),
      [required],
    )
  })
})

describe('which documents edit the title at the top', () => {
  it('is every document type with a title, in both workspaces', () => {
    const {Schema} = require('@sanity/schema') as typeof import('@sanity/schema')
    const {schemaTypes} = require('../schemaTypes/index.ts') as typeof import('../schemaTypes')
    const schema = Schema.compile({name: 'test', types: schemaTypes})
    const types = schema
      .getTypeNames()
      .map((name) => schema.get(name))
      .filter((type) => type?.type?.name === 'document' && hasInlineTitle(type))
      .map((type) => type.name)
      .sort()
    assert.deepEqual(types, [
      'blogPost',
      'flexPage',
      'homePage',
      'medium',
      'project',
      'service',
      'technology',
    ])
  })

  it('is wired into every document form', () => {
    const source = readFileSync(
      join(import.meta.dirname, '../components/DocumentInput.tsx'),
      'utf8',
    )
    assert.match(source, /<InlineTitle inputProps=\{objectProps\} \/>/)
    assert.match(source, /members: withoutTitleField\(objectProps\.members\)/)
  })
})

describe('the look of the title at the top', () => {
  it("replaces Sanity's title only where there is a title to edit", async () => {
    const {editorCss} = await import('../theme/editor-css.ts')
    const css = editorCss().replace(/\s+/g, ' ')
    assert.ok(
      css.includes(
        '[data-testid="document-panel-scroller"]:has([data-testid="inline-title"]) [data-testid="document-panel-document-title"] { display: none !important; }',
      ),
    )
    assert.ok(
      css.includes(
        '[data-testid="inline-title"] textarea:not(:focus) { text-transform: uppercase; }',
      ),
    )
    assert.match(
      css,
      /\[data-testid="inline-title"\] textarea:focus \{ font-family: "IBM Plex Mono"/,
    )
  })
})
