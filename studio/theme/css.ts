import {studioPalette, TINTS} from './palette.ts'
import {COLORS, MONO_FAMILY, PANEL} from './tokens.ts'

/** Sanity UI 5's composite font variables, with the sizes of its own styles.css. */
const FONT_SIZES = {
  body: {lineHeight: 1.5, sizes: [10, 13, 15, 18, 21]},
  code: {lineHeight: 1.5, sizes: [10, 13, 16, 19, 22]},
  eyebrow: {lineHeight: 1.15, sizes: [8.1, 9.5, 10.8, 12.25, 13.6, 15]},
  heading: {lineHeight: 1.25, sizes: [13, 16, 21, 27, 33, 38]},
} as const

const RADII = ['0', '1', '2', '3', '4', '5', '6', 'round']

type Declarations = Record<string, string>

function rule(selector: string, declarations: Declarations): string {
  const lines = Object.entries(declarations).map(([name, value]) => `  ${name}: ${value};`)
  return `${selector} {\n${lines.join('\n')}\n}`
}

/** The accent colors of Sanity UI 5. It calls its accent hue "blue". */
function accentVariables(accent: string): Declarations {
  const {blue} = studioPalette(accent)
  return {
    '--studio-accent': accent,
    ...Object.fromEntries(TINTS.map((tint) => [`--blue-${tint}`, blue[tint]])),
  }
}

/**
 * The CSS of one workspace's accent. StudioLayout renders it, so it changes with the workspace.
 */
export function accentCss(accent: string): string {
  return rule(':root:root', accentVariables(accent))
}

/**
 * Global CSS for what the theme doesn't reach. Half of the Studio is built with Sanity UI 5
 * (`ui5` in node_modules), which takes no theme: its fonts, corners and colors are CSS variables
 * on :root, in a cascade layer, so these unlayered rules win over them.
 */
export function baseCss(accent: string): string {
  const palette = studioPalette(accent)
  const ramps = Object.entries(palette).flatMap(([hue, ramp]) =>
    typeof ramp === 'string'
      ? [[`--${hue}`, ramp]]
      : TINTS.map((tint) => [`--${hue}-${tint}`, ramp[tint]]),
  )
  const fonts = Object.entries(FONT_SIZES).flatMap(([role, {lineHeight, sizes}]) =>
    sizes.map((size, index) => [`--${role}-${index}`, `400 ${size}px/${lineHeight} ${MONO_FAMILY}`]),
  )

  return [
    rule(':root', {
      // Sanity sets the scheme as an inline style; light-dark() must always pick the dark side.
      'color-scheme': 'dark !important',
      ...Object.fromEntries(ramps),
      ...accentVariables(accent),
      '--sans': MONO_FAMILY,
      '--mono': MONO_FAMILY,
      ...Object.fromEntries(fonts),
      ...Object.fromEntries(RADII.map((step) => [`--radius-${step}`, '0px'])),
      '--focus-outline': `2px solid ${COLORS.gray4}`,
      // Sanity's own separators are half transparent; the design's borders are one solid gray.
      '--separator-high': COLORS.gray3,
      '--separator-low': COLORS.gray2,
      '--shadow-outline-color': COLORS.gray3,
    }),
    rule('html, body', {'background': COLORS.black, 'font-family': MONO_FAMILY}),
    // Square corners where Sanity hardcodes them (avatars, switches, badges). Radio buttons stay
    // round, so they still look different from checkboxes.
    rule(
      '*:not([data-ui="Radio"], [data-ui="Radio"] *, input[type="radio"]), *::before, *::after',
      {'border-radius': '0 !important'},
    ),
    rule('::selection', {'background': 'var(--studio-accent)', 'color': COLORS.black}),
    rule('*', {'scrollbar-color': `${COLORS.gray3} transparent`, 'scrollbar-width': 'thin'}),
    // The line with the cursor in code fields and in Vision, which CodeMirror tints blue.
    rule('.cm-editor .cm-activeLine, .cm-editor .cm-activeLineGutter', {
      'background-color': `${COLORS.gray1} !important`,
    }),
    // Vision's "copy to clipboard" link has no color of its own, so it gets the browser's blue.
    rule('a[class*="queryCopyLink"]', {'color': 'var(--studio-accent)'}),
    // The sidebar and the lists inside it (Tags). Every card sets its own background, so the ones
    // inside need it too; a hovered, open or selected row keeps its own.
    rule(
      [
        '[data-ui="ListPane"][data-testid="structure-tool-list-pane"]',
        '[data-ui="ListPane"] [data-ui="Card"]',
        '[data-ui="ListPane"] [data-ui="PreviewCard"]:not([data-selected], [data-pressed], :hover)',
      ].join(',\n'),
      {'--card-bg-color': PANEL, 'background-color': PANEL},
    ),
    // Icons from Sanity UI 5 (the arrow, the status dot) don't know their row is selected.
    rule('[data-ui="PreviewCard"][data-selected] [data-ui="Icon"]', {
      'color': `${COLORS.black} !important`,
    }),
    // Safari on iPhone zooms into any field with smaller text, and stays zoomed.
    `@media (max-width: 599.98px) {\n${rule(
      'input, textarea, select, [contenteditable="true"], .cm-content',
      {'font-size': '16px !important'},
    )}\n}`,
  ].join('\n\n')
}
