/**
 * Preview selections. When one `select` path is the start of another (`images` and
 * `images.0.asset`), the Studio builds the shorter one by spreading the value into a plain
 * object, so an array arrives in `prepare` as {0: …, 1: …} and its length reads as 0. That made
 * every carousel in the body editor say "Carousel: 0 images".
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {schemaTypes} from '../schemaTypes'
import {carousel} from '../schemaTypes/objects/carousel'

type Preview = {select?: Record<string, string>; prepare?: (value: Record<string, unknown>) => {title?: string; media?: unknown}}

/** Every preview in the schema, nested inline types included, with where it was found. */
function previews(value: unknown, where: string, out: Array<{where: string; preview: Preview}> = []) {
  if (!value || typeof value !== 'object') return out
  if (Array.isArray(value)) {
    for (const item of value) previews(item, where, out)
    return out
  }
  const node = value as {name?: string; preview?: Preview; fields?: unknown[]; of?: unknown[]}
  const here = node.name ? `${where}/${node.name}` : where
  if (node.preview?.select) out.push({where: here, preview: node.preview})
  for (const child of [...(node.fields ?? []), ...(node.of ?? [])]) previews(child, here, out)
  return out
}

describe('preview select paths', () => {
  it('finds the previews to check, carousel among them', () => {
    assert.ok(previews(schemaTypes, '').some(({where}) => where === '/carousel'))
  })

  it('no path in a select is the start of another path in the same select', () => {
    const clashes = previews(schemaTypes, '').flatMap(({where, preview}) => {
      const paths = Object.values(preview.select ?? {})
      return paths.flatMap((a) => paths.filter((b) => b.startsWith(`${a}.`)).map((b) => `${where}: '${a}' and '${b}'`))
    })
    assert.deepEqual(clashes, [])
  })
})

describe('carousel preview', () => {
  const prepare = (carousel as unknown as {preview: Preview}).preview.prepare!
  const asset = (ref: string) => ({_type: 'reference', _ref: ref})

  it('counts the images and shows the first one', () => {
    const preview = prepare({images: [{_key: 'a', asset: asset('image-a')}, {_key: 'b', asset: asset('image-b')}]})
    assert.equal(preview.title, 'Carousel: 2 images')
    assert.deepEqual(preview.media, asset('image-a'))
  })

  it('says 1 image and 0 images', () => {
    assert.equal(prepare({images: [{_key: 'a', asset: asset('image-a')}]}).title, 'Carousel: 1 image')
    assert.equal(prepare({}).title, 'Carousel: 0 images')
  })
})
