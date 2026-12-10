/**
 * Dithered images pick their dot color from the block they sit on: white dots on mint, mint dots
 * on white (and on black). surfaceTone.ts holds the rule; DitheredImage applies it by default.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { toneForBackground, toneForSurface, type Rgba } from '../components/design-system/media/surfaceTone.ts'

const MINT: Rgba = [133, 255, 167, 255] // --mint, #85ffa7
const WHITE: Rgba = [255, 255, 255, 255]
const BLACK: Rgba = [0, 0, 0, 255]
const CLEAR: Rgba = [0, 0, 0, 0]
const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8')

describe('dither dot color from the surrounding block (surfaceTone.ts)', () => {
  it('is white on a green block and mint on a white one', () => {
    assert.equal(toneForBackground(MINT), 'white')
    assert.equal(toneForBackground([46, 204, 113, 255]), 'white', 'any green, not just the mint token')
    assert.equal(toneForBackground(WHITE), 'mint')
  })

  it('skips transparent and black backgrounds (the page, or a black frame around the image)', () => {
    assert.equal(toneForBackground(CLEAR), null)
    assert.equal(toneForBackground(BLACK), null)
    assert.equal(toneForSurface([CLEAR, BLACK, CLEAR, MINT, BLACK]), 'white', 'a portrait frame inside a mint block')
    assert.equal(toneForSurface([CLEAR, WHITE, MINT]), 'mint', 'the nearest colored block decides')
  })

  it('stays mint on the black page', () => {
    assert.equal(toneForSurface([CLEAR, CLEAR, BLACK]), 'mint')
    assert.equal(toneForSurface([]), 'mint')
  })

  it('is what DitheredImage, SiteImage, AsciiPortrait, Testimonial and MediaWrap use unless a tone is passed', () => {
    const dither = read('components/design-system/media/DitheredImage.tsx')
    assert.match(dither, /tone = "auto", ink: inkProp/)
    assert.match(dither, /const dots = ink === "auto" \? TONES\[toneForSurface\(ancestorBackgrounds\(el\)\)\] : ink;/)
    assert.match(dither, /for \(let n = el\.parentElement; n; n = n\.parentElement\)/)
    // The wrappers pass `tone` through without a default of their own.
    assert.match(read('components/design-system/media/SiteImage.tsx'), /position = "50% 50%", tone, treatment/)
    assert.match(read('components/design-system/ascii/AsciiPortrait.tsx'), /height = 200, tone, position/)
    assert.match(read('components/design-system/testimonial/Testimonial.tsx'), /photoAlt, tone, hideImage/)
    assert.doesNotMatch(read('components/design-system/content/MediaWrap.tsx'), /tone = 'mint'/)
  })
})
