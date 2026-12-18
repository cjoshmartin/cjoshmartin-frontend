/** The pixel icons as Sanity icons (components/StudioIcon.tsx), and where the Studio uses them. */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

import {studioIcon} from '../components/StudioIcon.tsx'
import {schemaTypes} from '../schemaTypes/index.ts'
import {GROUPS} from '../schemaTypes/shared/fields.ts'

describe('studioIcon', () => {
  it('draws the icon the way Sanity sizes its own: 1em, marked as an icon, hidden', () => {
    const html = renderToStaticMarkup(createElement(studioIcon('rss')))
    assert.match(html, /^<svg data-sanity-icon="rss" width="1em" height="1em"/)
    assert.match(html, /aria-hidden="true"/)
    assert.match(html, /<path transform="translate\(-5.5 -5.5\)" d="M/)
  })

  it('is an image with a name when it has a label', () => {
    const html = renderToStaticMarkup(
      createElement(studioIcon('world'), {'aria-label': 'No favicon'}),
    )
    assert.match(html, /role="img"/)
    assert.match(html, /aria-label="No favicon"/)
    assert.doesNotMatch(html, /aria-hidden/)
  })

  it('gives the same component for the same name', () => {
    assert.equal(studioIcon('tag'), studioIcon('tag'))
    assert.notEqual(studioIcon('tag'), studioIcon('quote'))
  })
})

describe('icons in the Studio', () => {
  const iconName = (icon: unknown) => (icon as {displayName?: string} | undefined)?.displayName

  it('every document type and every tab has a pixel icon', () => {
    const documents = schemaTypes.filter((type) => type.type === 'document')
    assert.ok(documents.length >= 11)
    for (const type of documents) {
      assert.match(iconName(type.icon) ?? 'none', /^StudioIcon\(/, type.name)
      for (const group of ('groups' in type && type.groups) || []) {
        // Sanity's hidden "All fields" tab (HIDDEN_ALL_FIELDS_GROUP) is not shown, so has no icon.
        if (group.hidden === true) continue
        assert.match(iconName(group.icon) ?? 'none', /^StudioIcon\(/, `${type.name}: ${group.name}`)
      }
    }
    for (const group of Object.values(GROUPS)) assert.match(iconName(group.icon)!, /^StudioIcon\(/)
  })
})
