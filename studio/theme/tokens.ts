/**
 * The Studio's colors: the site's design tokens (components/design-system/tokens.css), plus the
 * few the Studio needs on top. test/theme.test.ts compares them with that file.
 */

export const COLORS = {
  black: '#000000',
  white: '#ffffff',
  mint: '#85ffa7',
  teal: '#006666',
  gray1: '#1a1a1a',
  gray2: '#2b2b2b',
  gray3: '#444444',
  gray4: '#777777',
  gray5: '#a3a3a3',
  gray6: '#d4d4d4',
  gray7: '#f0f0f0',
  codeFunction: '#5ce9f0',
  codeString: '#f5cb70',
  codeNumber: '#e3bdff',
  codeType: '#9bd5ff',
} as const

/** The sidebar and other quiet panels: the design's near-black, which the site has no token for. */
export const PANEL = '#0d0d0d'

/** The accent of each workspace: staging is white, so it is never mistaken for production. */
export const ACCENTS = {production: COLORS.mint, staging: COLORS.white} as const

export type StudioWorkspace = keyof typeof ACCENTS

export const MONO_FAMILY =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

/** Headings: document titles and the Links page. */
export const DISPLAY_FAMILY = `"Silkscreen", ${MONO_FAMILY}`
