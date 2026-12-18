/**
 * The testimonial editor: the ASCII art fields are hidden (the testimonial-ascii-art Function still
 * reads and writes them), the photo field shows the home page card under it, and the card shows
 * the form's values the way the site shows a published testimonial.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {TestimonialImageInput} from '../components/TestimonialImageInput'
import {testimonialCardData} from '../lib/testimonial-card'
import {testimonial} from '../schemaTypes/documents/testimonial'

interface FieldSettings {
  name: string
  hidden?: unknown
  readOnly?: unknown
  group?: unknown
  components?: {input?: unknown}
}

function field(name: string): FieldSettings {
  const found = (testimonial.fields as FieldSettings[]).find((candidate) => candidate.name === name)
  assert.ok(found, `no ${name} field`)
  return found
}

// The generator's markup (functions/testimonial-ascii-art/generate.ts renderAsciiArtHtml).
const GENERATED = '<span>\n  <span style="color: #373737">:</span>\n  <br/>\n</span>\n'

function block(key: string, text: string) {
  return {
    _type: 'block',
    _key: key,
    style: 'normal',
    markDefs: [],
    children: [{_type: 'span', _key: `${key}-span`, text, marks: []}],
  }
}

describe('testimonial schema', () => {
  it('hides the ASCII art fields and keeps them read-only, in no group', () => {
    for (const name of ['asciiArt', 'asciiArtSource']) {
      assert.equal(field(name).hidden, true, name)
      assert.equal(field(name).readOnly, true, name)
      assert.equal(field(name).group, undefined, name)
    }
  })

  it('has no ASCII art group', () => {
    assert.deepEqual(
      testimonial.groups?.filter((group) => !('hidden' in group && group.hidden)).map((group) => group.name),
      ['content', 'migration'],
    )
  })

  it('shows the home page card under the photo', () => {
    assert.equal(field('image').components?.input, TestimonialImageInput)
  })
})

describe('testimonialCardData', () => {
  it('maps the form values to what the card shows, with the quote as plain text', () => {
    const data = testimonialCardData({
      firstName: 'Ada',
      lastName: 'Lovelace',
      jobTitle: 'Analyst',
      relationship: 'worked together',
      link: 'https://example.com/ada',
      body: [block('a', 'First paragraph.'), block('b', 'Second.')],
      asciiArt: GENERATED,
      image: {alt: 'Ada at her desk'},
    })
    assert.deepEqual({...data, asciiArt: undefined}, {
      firstName: 'Ada',
      lastName: 'Lovelace',
      jobTitle: 'Analyst',
      relationship: 'worked together',
      link: 'https://example.com/ada',
      body: 'First paragraph.\n\nSecond.',
      asciiArt: undefined,
      imageAlt: 'Ada at her desk',
    })
    assert.deepEqual(
      data.asciiArt?.pieces.map((piece) => piece.type),
      ['space', 'char', 'space', 'br', 'space'],
    )
  })

  it('shows empty text, no link and no art for a new testimonial', () => {
    assert.deepEqual(testimonialCardData(undefined), {
      firstName: '',
      lastName: '',
      jobTitle: '',
      relationship: '',
      link: undefined,
      body: '',
      asciiArt: null,
      imageAlt: '',
    })
  })

  it('shows no art when the stored art is not the generator markup', () => {
    const injected = '<img src="x" onerror="alert(1)">'
    assert.equal(testimonialCardData({asciiArt: injected}).asciiArt, null)
  })
})
