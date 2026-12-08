import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {describeOwnerEdit, OWNER_EDITS, ownerEdits, withOwnerEdits, withoutOwnerEdits, type OwnerEdit} from '../src/owner-edits'
import {stableStringify} from '../src/util'

const edits: OwnerEdit[] = [
  {
    dataset: 'production',
    docId: 'homePage',
    field: 'seo',
    value: {_type: 'seo', title: 'Home page'},
    publishedAt: '2026-12-05T08:41:59Z',
    reason: 'kept',
  },
]

const transformedHome = {_id: 'homePage', _type: 'homePage', title: 'Home'}

describe('owner edits', () => {
  it('apply only to their dataset and document', () => {
    assert.equal(ownerEdits('production', 'homePage', edits).length, 1)
    assert.equal(ownerEdits('staging', 'homePage', edits).length, 0)
    assert.equal(ownerEdits('production', 'drafts.homePage', edits).length, 0)
    assert.deepEqual(withOwnerEdits('staging', transformedHome, edits), transformedHome)
  })

  it('make the transformed document what the dataset holds, and undo that', () => {
    const edited = withOwnerEdits('production', transformedHome, edits)
    assert.deepEqual(edited, {...transformedHome, seo: {_type: 'seo', title: 'Home page'}})
    // The field the transform did not set is left out again, not set to undefined.
    const imported = withoutOwnerEdits('production', edited, transformedHome, edits)
    assert.equal(stableStringify(imported), stableStringify(transformedHome))
    assert.ok(!('seo' in imported))
  })

  it('restore a field the transform set to its transformed value', () => {
    const transformed = {...transformedHome, seo: {_type: 'seo', title: 'Old'}}
    const stored = {...transformedHome, seo: {_type: 'seo', title: 'Home page'}}
    assert.deepEqual(withoutOwnerEdits('production', stored, transformed, edits), transformed)
  })

  it('accept no other change: a different value still differs', () => {
    const stored = {...transformedHome, seo: {_type: 'seo', title: 'Home page!'}}
    assert.notEqual(stableStringify(stored), stableStringify(withOwnerEdits('production', transformedHome, edits)))
  })

  it('list the production home page SEO title', () => {
    const [home] = ownerEdits('production', 'homePage')
    assert.deepEqual(home?.value, {_type: 'seo', title: 'Home page'})
    assert.match(describeOwnerEdit(home!), /^homePage\.seo is \{"_type":"seo","title":"Home page"\} \(owner's edit published 2026-12-05T08:41:59Z: /)
    assert.ok(OWNER_EDITS.every((edit) => !edit.field.startsWith('_')), 'system and type fields are never owner edits')
  })

  it('list the staging copy of the home page SEO title that the restore rehearsal made', () => {
    const [home] = ownerEdits('staging', 'homePage')
    assert.deepEqual(home?.value, ownerEdits('production', 'homePage')[0]?.value)
    assert.match(describeOwnerEdit(home!), /^homePage\.seo is \{"_type":"seo","title":"Home page"\} \(owner's edit published 2026-12-06T21:44:04Z: /)
  })
})
