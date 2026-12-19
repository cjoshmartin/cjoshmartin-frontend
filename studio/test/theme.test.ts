/**
 * The Studio's look (theme/): the colors of both workspaces, their contrast, and that the Studio
 * stays in step with the site's design tokens.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {describe, it} from 'node:test'

import {getContrastRatio} from '@sanity/ui/theme'

import {accentCss, baseCss} from '../theme/css.ts'
import {mixColors, rampOf} from '../theme/palette.ts'
import {studioTheme} from '../theme/theme.ts'
import {ACCENTS, COLORS, MONO_FAMILY, PANEL, type StudioWorkspace} from '../theme/tokens.ts'

const WORKSPACES = Object.keys(ACCENTS) as StudioWorkspace[]

/** The site's token each Studio color copies. */
const SITE_TOKENS: Record<keyof typeof COLORS, string> = {
  black: '--black',
  white: '--white',
  mint: '--mint',
  teal: '--teal',
  gray1: '--gray-1',
  gray2: '--gray-2',
  gray3: '--gray-3',
  gray4: '--gray-4',
  gray5: '--gray-5',
  gray6: '--gray-6',
  gray7: '--gray-7',
  codeFunction: '--code-function',
  codeString: '--code-string',
  codeNumber: '--code-number',
  codeType: '--code-type',
}

describe('tokens', () => {
  const css = readFileSync(
    new URL('../../components/design-system/tokens.css', import.meta.url),
    'utf8',
  )

  for (const [name, token] of Object.entries(SITE_TOKENS)) {
    it(`${name} is the site's ${token}`, () => {
      const value = new RegExp(`^\\s*${token}:\\s*(#[0-9a-f]{6});`, 'm').exec(css)?.[1]
      assert.equal(COLORS[name as keyof typeof COLORS], value)
    })
  }
})

describe('palette', () => {
  it('mixes two colors', () => {
    assert.equal(mixColors('#ffffff', '#000000', 1), '#ffffff')
    assert.equal(mixColors('#ffffff', '#000000', 0), '#000000')
    assert.equal(mixColors('#ff0000', '#0000ff', 0.5), '#800080')
  })

  it('keeps the color itself at 400', () => {
    assert.equal(rampOf(COLORS.mint)[400], COLORS.mint)
  })
})

for (const workspace of WORKSPACES) {
  describe(`studioTheme('${workspace}')`, () => {
    const accent = ACCENTS[workspace]
    const theme = studioTheme(workspace).v2!
    const page = theme.color.dark.default

    it('has the colors of the design', () => {
      assert.equal(page.bg, COLORS.black)
      assert.equal(page.fg, COLORS.gray7)
      assert.equal(page.muted.fg, COLORS.gray5)
      assert.equal(page.border, COLORS.gray2)
      assert.equal(page.focusRing, COLORS.gray4)
      assert.equal(page.input.default.enabled.border, COLORS.gray3)
      assert.equal(theme.color.dark.transparent.bg, PANEL)
    })

    it("colors code in the editor with the site's code colors, keywords mint in both workspaces", () => {
      const {syntax} = page
      assert.equal(syntax.keyword, COLORS.mint)
      assert.equal(syntax.atrule, COLORS.mint)
      assert.equal(syntax.function, COLORS.codeFunction)
      assert.equal(syntax.string, COLORS.codeString)
      assert.equal(syntax.number, COLORS.codeNumber)
      assert.equal(syntax.comment, COLORS.gray5)
    })

    it('fills the selected row and the main button with the accent, with black text', () => {
      const {selected} = page.selectable.default
      assert.deepEqual([selected.bg, selected.fg, selected.muted.fg], [accent, '#000000', '#000000'])
      const {enabled} = page.button.default.primary
      assert.deepEqual([enabled.bg, enabled.fg], [accent, '#000000'])
    })

    it('looks the same in the light scheme', () => {
      assert.deepEqual(theme.color.light, theme.color.dark)
      const {color} = studioTheme(workspace)
      assert.deepEqual(color.light, color.dark)
    })

    it('has square corners and one font', () => {
      assert.deepEqual([...new Set(theme.radius)], [0])
      for (const role of Object.values(theme.font)) assert.equal(role.family, MONO_FAMILY)
    })

    it('keeps text readable (4.5:1)', () => {
      const button = page.button.default.primary
      const pairs: [string, string, string][] = [
        ['text', page.bg, page.fg],
        ['muted text', page.bg, page.muted.fg],
        ['muted text in the sidebar', PANEL, page.muted.fg],
        ['muted text on a hovered row', page.selectable.default.hovered.bg, page.muted.fg],
        ['link', page.bg, page.link.fg],
        ['selected row', page.selectable.default.selected.bg, page.selectable.default.selected.fg],
        ['main button', button.enabled.bg, button.enabled.fg],
        ['hovered main button', button.hovered.bg, button.hovered.fg],
        ['pressed main button', button.pressed.bg, button.pressed.fg],
        ['error', theme.color.dark.critical.bg, theme.color.dark.critical.fg],
        ['warning', theme.color.dark.caution.bg, theme.color.dark.caution.fg],
        ['invalid input', page.input.invalid.enabled.bg, page.input.invalid.enabled.fg],
      ]
      for (const [name, background, text] of pairs) {
        const ratio = getContrastRatio(background, text)
        assert.ok(ratio >= 4.5, `${name}: ${text} on ${background} is ${ratio.toFixed(2)}:1`)
      }
    })
  })
}

it('keeps errors red and warnings yellow, apart from the accent', () => {
  const {dark} = studioTheme('production').v2!.color
  const tones = [dark.critical.bg, dark.caution.bg, dark.positive.bg]
  assert.equal(new Set(tones).size, 3)
})

describe('global CSS, for the parts that take no theme', () => {
  const css = baseCss(ACCENTS.production)

  /** The custom properties Sanity UI 5 declares on :root, from the installed version. */
  const library = readFileSync(
    new URL('../node_modules/ui5/dist/styles.css', import.meta.url),
    'utf8',
  )
  const declared = new Set(Array.from(library.matchAll(/(--[a-z0-9-]+):/g), ([, name]) => name))

  it('only sets variables that Sanity UI 5 still has', () => {
    // A Sanity update that renames one would silently bring its own look back.
    const names = Array.from(css.matchAll(/^\s+(--[a-z0-9-]+):/gm), ([, name]) => name)
    const own = new Set(['--studio-accent', '--card-bg-color'])
    assert.deepEqual(
      names.filter((name) => !own.has(name) && !declared.has(name)),
      [],
    )
  })

  it("covers every font, corner and color variable of Sanity UI 5's", () => {
    const themed = [...declared].filter((name) =>
      /^--(sans|mono|radius-.+|(body|code|eyebrow|heading)-\d|(gray|blue|red|yellow|green|purple|magenta|orange|cyan)-\d+)$/.test(
        name,
      ),
    )
    assert.ok(themed.length > 100)
    assert.deepEqual(
      themed.filter((name) => !css.includes(`${name}:`)),
      [],
    )
  })

  it('always uses the dark side of light-dark()', () => {
    assert.match(css, /color-scheme: dark !important/)
  })

  it('gives each workspace its own accent', () => {
    assert.match(accentCss(ACCENTS.staging), /--studio-accent: #ffffff;/)
    assert.match(accentCss(ACCENTS.production), /--blue-400: #85ffa7;/)
  })
})
