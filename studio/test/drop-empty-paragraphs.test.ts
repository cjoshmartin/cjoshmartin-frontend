/**
 * The drop-empty-paragraphs migration: every plain paragraph with no text is removed from blog post
 * and project bodies; headings, list items, paragraphs with any text and blocks holding an inline
 * object are kept; a second run changes nothing. Nothing here reads a dataset.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import migration from '../migrations/2026-12-19-drop-empty-paragraphs'
import {
  type BodyItem,
  emptyParagraphs,
  isEmptyParagraph,
  MIGRATED_TYPES,
  MIGRATION_FILTER,
  type MigratedDocument,
} from '../migrations/2026-12-19-drop-empty-paragraphs/changes'

const block = (key: string | undefined, text: string | string[], extra: Partial<BodyItem> = {}): BodyItem => ({
  _type: 'block',
  ...(key ? {_key: key} : {}),
  style: 'normal',
  markDefs: [],
  children: (Array.isArray(text) ? text : [text]).map((t, i) => ({_type: 'span', _key: `s${i}`, text: t, marks: []})),
  ...extra,
})
const image = (key: string): BodyItem => ({_type: 'imageBlock', _key: key, layout: 'fullwidth'})

const post = (body: BodyItem[] | null | undefined, _id = 'blogPost-1'): MigratedDocument => ({_id, _type: 'blogPost', body})

describe('drop-empty-paragraphs: what counts as empty', () => {
  it('is a plain paragraph whose spans have no text, or that has no children', () => {
    assert.equal(isEmptyParagraph(block('a', '')), true)
    assert.equal(isEmptyParagraph(block('a', ['', ''])), true)
    assert.equal(isEmptyParagraph(block('a', '', {style: undefined})), true, 'no style is a paragraph')
    assert.equal(isEmptyParagraph({_type: 'block', _key: 'a', style: 'normal', children: []}), true)
    assert.equal(isEmptyParagraph({_type: 'block', _key: 'a', style: 'normal'}), true)
  })

  it('keeps paragraphs with any text, headings, list items, inline objects and other blocks', () => {
    assert.equal(isEmptyParagraph(block('a', 'Hello')), false)
    assert.equal(isEmptyParagraph(block('a', ['', 'x'])), false)
    assert.equal(isEmptyParagraph(block('a', ' ')), false, 'a space is text')
    // A line break (Shift+Enter in the Studio) is stored as "\n" in the span: it is not an empty paragraph.
    assert.equal(isEmptyParagraph(block('a', 'First line\nSecond line')), false, 'text with a line break')
    assert.equal(isEmptyParagraph(block('a', '\n')), false, 'a paragraph that is only a line break')
    assert.equal(isEmptyParagraph(block('a', ['Text', '\n'])), false, 'a line break in its own span')
    assert.equal(isEmptyParagraph(block('a', '', {style: 'h2'})), false)
    assert.equal(isEmptyParagraph(block('a', '', {listItem: 'bullet'})), false)
    assert.equal(
      isEmptyParagraph({_type: 'block', _key: 'a', style: 'normal', children: [{_type: 'inlineThing', _key: 'i'}]}),
      false,
    )
    assert.equal(isEmptyParagraph(image('i')), false)
    assert.equal(isEmptyParagraph(null), false)
  })
})

describe('drop-empty-paragraphs: one document', () => {
  it('finds every empty paragraph in body order', () => {
    const body = [block('e1', ''), image('i'), block('e2', ''), block('t', 'Text'), block(undefined, '')]
    assert.deepEqual(emptyParagraphs(post(body)), [
      {key: 'e1', index: 0},
      {key: 'e2', index: 2},
      {key: undefined, index: 4},
    ])
  })

  it('handles projects, drafts and release versions the same way as published blog posts', () => {
    const body = [block('e1', ''), block('t', 'Text')]
    const expected = [{key: 'e1', index: 0}]
    for (const document of [
      {_id: 'project-1', _type: 'project', body},
      post(body, 'drafts.blogPost-1'),
      post(body, 'versions.r1.blogPost-1'),
    ]) {
      assert.deepEqual(emptyParagraphs(document), expected, document._id)
    }
  })

  it('changes nothing once cleaned (a second run), or without a body', () => {
    assert.deepEqual(emptyParagraphs(post([block('t', 'Text'), image('i')])), [])
    assert.deepEqual(emptyParagraphs(post(null)), [])
    assert.deepEqual(emptyParagraphs(post(undefined)), [])
  })
})

describe('drop-empty-paragraphs: the migration', () => {
  const run = (document: MigratedDocument) =>
    JSON.parse(
      JSON.stringify((migration.migrate as {document: (doc: unknown, context: unknown) => unknown}).document(document, {})),
    )

  it('runs on blog posts and projects that still have a paragraph with no text', () => {
    assert.deepEqual(migration.documentTypes, ['blogPost', 'project'])
    assert.deepEqual([...MIGRATED_TYPES], ['blogPost', 'project'])
    assert.equal(migration.filter, MIGRATION_FILTER)
    assert.equal(
      MIGRATION_FILTER,
      'count(body[_type == "block" && !defined(listItem) && (!defined(style) || style == "normal") && length(pt::text(@)) == 0]) > 0',
    )
  })

  it('removes each empty paragraph by its key', () => {
    assert.deepEqual(run(post([block('e1', ''), image('i'), block('e2', ''), block('t', 'Text')])), [
      {path: ['body', {_key: 'e1'}], op: {type: 'unset'}},
      {path: ['body', {_key: 'e2'}], op: {type: 'unset'}},
    ])
  })

  it('removes a paragraph without a key by its position, last first, before the keyed ones', () => {
    assert.deepEqual(run(post([block(undefined, ''), block('e', ''), block('t', 'Text'), block(undefined, '')])), [
      {path: ['body'], op: {type: 'truncate', startIndex: 3, endIndex: 4}},
      {path: ['body'], op: {type: 'truncate', startIndex: 0, endIndex: 1}},
      {path: ['body', {_key: 'e'}], op: {type: 'unset'}},
    ])
  })

  it('does nothing once cleaned', () => {
    assert.deepEqual(run(post([block('t', 'Text'), image('i')])), [])
  })
})
