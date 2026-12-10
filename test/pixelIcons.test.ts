/**
 * The pixel icons (components/design-system/icons/): every icon's data is valid and registered, an
 * icon picks the master and scale the handoff specifies for each text size, it renders as a crisp
 * currentColor SVG on the server, and the Tabler tracer behind `npm run icons:tabler` draws 1px lines.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { IconsDemo } from '../app/design-system/sections/IconsDemo.tsx'
import { PixelIcon } from '../components/design-system/icons/PixelIcon.tsx'
import {
  bestFit,
  pixelPath,
  pixels,
  PIXEL_ICON_GROUPS,
  resolveFit,
  validatePixelIcon,
  type PixelMasters,
} from '../components/design-system/icons/pixelGrid.ts'
import { isPixelIconName, PIXEL_ICON_NAMES, PIXEL_ICONS, pixelIconsByGroup } from '../components/design-system/icons/registry.ts'
import { parseSvg, pathToPolylines, rasterize } from '../scripts/pixel-icons/trace.mjs'

const ROOT = join(import.meta.dirname, '..')
const PIXEL_DIR = join(ROOT, 'components/design-system/icons/pixel')

const square = (n: number, fill = 'a') => Array.from({ length: n }, () => fill.repeat(n))
const FULL: PixelMasters = { 5: { rows: square(5) }, 7: { rows: square(7) }, 9: { rows: square(9) }, 11: { rows: square(11) } }

describe('the pixel icon set', () => {
  it('has the 36 icons of the handoff', () => {
    assert.ok(PIXEL_ICON_NAMES.length >= 36, `only ${PIXEL_ICON_NAMES.length} icons`)
    for (const name of ['external-link', 'arrow-right', 'brand-github', 'cpu', 'api', 'brand-figma']) assert.ok(isPixelIconName(name), name)
  })

  for (const name of PIXEL_ICON_NAMES) {
    it(`${name} is valid: n rows of n characters of a, b and ., with the 9 and 11 masters`, () => {
      assert.deepEqual(validatePixelIcon(PIXEL_ICONS[name]), [])
    })
  }

  it('registers every file in icons/pixel/ under its own name, exported in camelCase', () => {
    const files = readdirSync(PIXEL_DIR).filter((file) => file.endsWith('.ts'))
    assert.deepEqual(files.map((file) => file.replace(/\.ts$/, '')).sort(), [...PIXEL_ICON_NAMES].sort())
    for (const file of files) {
      const name = file.replace(/\.ts$/, '')
      const camel = name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase())
      const source = readFileSync(join(PIXEL_DIR, file), 'utf8')
      assert.match(source, new RegExp(`export const ${camel} = definePixelIcon\\(\\{\\n  name: '${name}',`), file)
    }
  })

  it('puts every icon in a known group, in group order', () => {
    const groups = pixelIconsByGroup()
    assert.deepEqual(
      groups.map((g) => g.group),
      PIXEL_ICON_GROUPS.filter((group) => groups.some((g) => g.group === group)),
    )
    assert.equal(groups.flatMap((g) => g.names).length, PIXEL_ICON_NAMES.length)
  })

  it('keeps the handoff drawing of external-link at 11 (its worked example)', () => {
    assert.deepEqual(PIXEL_ICONS['external-link'].masters[11]!.rows, [
      '......aaaaa',
      '.........aa',
      'bbbbb...a.a',
      'b......a..a',
      'b.....a...a',
      'b....a.....',
      'b.......b..',
      'b.......b..',
      'b.......b..',
      'b.......b..',
      'bbbbbbbbb..',
    ])
  })

  it('reports bad data', () => {
    const errors = validatePixelIcon({ name: 'bad', group: 'Tech', masters: { 9: { rows: [...square(8), 'aaaaaaaaa'] }, 11: { rows: [...square(10), 'aaaaaaaaaaz'] } } })
    assert.ok(errors.includes('bad 9 row 0: 8 characters, expected 9'), errors.join('\n'))
    assert.ok(errors.includes('bad 11 row 10: only a, b and . are allowed'), errors.join('\n'))
    assert.ok(validatePixelIcon({ name: 'bad', group: 'Tech', masters: { 11: { rows: square(11) } } }).some((e) => /9 and 11 masters are required/.test(e)))
  })
})

describe('fitting an icon to its text', () => {
  it('picks the handoff master × scale at each step of the type scale', () => {
    const picks = Object.fromEntries(
      [12, 14, 16, 18, 20, 24, 28, 32, 48].map((px) => {
        const { master, scale } = bestFit(px, FULL)
        return [px, `${master}x${scale}`]
      }),
    )
    assert.deepEqual(picks, { 12: '9x1', 14: '11x1', 16: '11x1', 18: '11x1', 20: '7x2', 24: '9x2', 28: '11x2', 32: '11x2', 48: '11x3' })
  })

  it('uses only the masters an icon has', () => {
    assert.deepEqual(Object.keys(PIXEL_ICONS.api.masters), ['9', '11'])
    assert.deepEqual(bestFit(20, PIXEL_ICONS.api.masters), { master: 11, scale: 1 })
    assert.deepEqual(bestFit(8, PIXEL_ICONS.api.masters), { master: 9, scale: 1 })
  })

  it('falls back from a forced master the icon lacks to the nearest drawn one', () => {
    assert.deepEqual(resolveFit(PIXEL_ICONS.api.masters, { master: 7, scale: 8 }), { master: 9, scale: 8 })
    assert.deepEqual(resolveFit(FULL, { master: 7, fontSize: 28 }), { master: 7, scale: 3 })
  })

  it('keeps a dithered pixel only where (row + col) % 2 === phase', () => {
    assert.deepEqual(pixels({ rows: ['bb', 'bb'] }), [
      [true, false],
      [false, true],
    ])
    assert.deepEqual(pixels({ phase: 1, rows: ['ba', 'b.'] }), [
      [false, true],
      [true, false],
    ])
  })

  it('merges each horizontal run of pixels into one box', () => {
    assert.equal(pixelPath({ rows: ['..aaa', 'a.a.a', '.....', 'aaaaa', 'bbbbb'] }), 'M2 0h3v1h-3zM0 1h1v1h-1zM2 1h1v1h-1zM4 1h1v1h-1zM0 3h5v1h-5zM0 4h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1z')
  })
})

describe('PixelIcon', () => {
  const render = (props: Parameters<typeof PixelIcon>[0]) => renderToStaticMarkup(createElement(PixelIcon, props))

  it('with a size, renders the fitted master on the server as a crisp currentColor SVG', () => {
    const markup = render({ name: 'external-link', size: 14 })
    assert.match(markup, /^<svg [^>]*viewBox="0 0 11 11" width="11" height="11"/)
    assert.match(markup, /shape-rendering="crispEdges"/)
    assert.match(markup, /fill="currentColor"/)
    assert.match(markup, /data-fit="11x1"/)
    assert.match(markup, /vertical-align:baseline/)
    assert.match(markup, /<path d="M6 0h5v1h-5z/)
    assert.equal(render({ name: 'external-link', size: 20 }).match(/data-fit="([^"]+)"/)?.[1], '7x2')
  })

  it('is decorative without a label, and a named image with one', () => {
    const decorative = render({ name: 'x', size: 14 })
    assert.match(decorative, /aria-hidden="true"/)
    assert.doesNotMatch(decorative, /role=/)
    const named = render({ name: 'x', size: 14, label: 'Close' })
    assert.match(named, /role="img"/)
    assert.match(named, /aria-label="Close"/)
    assert.doesNotMatch(named, /aria-hidden/)
  })

  it('without a size, renders its biggest master at 0.72em until the browser measures the font', () => {
    const markup = render({ name: 'brand-github' })
    assert.match(markup, /viewBox="0 0 11 11" width="0.72em" height="0.72em"/)
    assert.doesNotMatch(markup, /data-fit/)
  })

  it('draws a forced master and scale, with a debug grid on request', () => {
    const markup = render({ name: 'cpu', master: 9, scale: 8, grid: true })
    assert.match(markup, /viewBox="0 0 9 9" width="72" height="72"/)
    assert.match(markup, /data-fit="9x8"/)
    assert.match(markup, /<rect /, 'faint dots where the dither dropped pixels')
  })

  it('renders nothing for a name outside the set', () => {
    assert.equal(render({ name: 'not-an-icon' as never, size: 14 }), '')
  })
})

describe('the Icons demo on /design-system', () => {
  it('shows every icon in the set', () => {
    const markup = renderToStaticMarkup(createElement(IconsDemo))
    for (const name of PIXEL_ICON_NAMES) assert.ok(markup.includes(`data-pixel-icon="${name}"`), `${name} is not on the page`)
  })
})

describe('the Tabler tracer', () => {
  it('reads paths with arcs, curves and relative commands', () => {
    const [circle] = pathToPolylines('M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0')
    const xs = circle!.points.map((p: number[]) => p[0]!)
    assert.ok(Math.abs(Math.min(...xs) - 3) < 1e-6 && Math.abs(Math.max(...xs) - 21) < 0.05)
    assert.equal(pathToPolylines('M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5').length, 2)
  })

  it('skips Tabler’s invisible frame and draws strokes as 1px lines', () => {
    const svg = '<svg viewBox="0 0 24 24"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 12h16" /><path d="M12 4v16" /></svg>'
    const rows = rasterize(parseSvg(svg).polylines, 11)
    assert.equal(rows[5], 'aaaaaaaaaaa')
    assert.deepEqual(
      rows.filter((_: string, r: number) => r !== 5),
      Array(10).fill('.....a.....'),
    )
  })

  it('draws a diagonal as single pixels corner to corner', () => {
    const rows = rasterize(parseSvg('<svg viewBox="0 0 24 24"><path d="M4 4l16 16" /></svg>').polylines, 7)
    assert.deepEqual(rows, ['a......', '.a.....', '..a....', '...a...', '....a..', '.....a.', '......a'])
  })
})
