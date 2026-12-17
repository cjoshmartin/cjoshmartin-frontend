import {COLORS, PANEL} from './tokens.ts'

/** The steps of a color ramp in Sanity UI, light to dark. */
export const TINTS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
export type Tint = (typeof TINTS)[number]
export type Ramp = Record<Tint, string>

/** `amount` of `color` over `base`, both `#rrggbb`. */
export function mixColors(color: string, base: string, amount: number): string {
  const channel = (hex: string, index: number) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)
  return `#${[0, 1, 2]
    .map((index) => channel(color, index) * amount + channel(base, index) * (1 - amount))
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`
}

/**
 * A ramp around one bright color, for a black page: 400 is the color itself, lighter steps go to
 * white and darker ones to black (950 and 900 are the tinted backgrounds of cards and badges).
 */
export function rampOf(color: string): Ramp {
  const light = (amount: number) => mixColors(color, COLORS.white, amount)
  const dark = (amount: number) => mixColors(color, COLORS.black, amount)
  return {
    50: light(0.15),
    100: light(0.3),
    200: light(0.5),
    300: light(0.75),
    400: color,
    500: dark(0.8),
    600: dark(0.6),
    700: dark(0.4),
    800: dark(0.28),
    900: dark(0.18),
    950: dark(0.1),
  }
}

const GRAY: Ramp = {
  50: COLORS.white,
  100: COLORS.gray7,
  200: COLORS.gray7,
  300: COLORS.gray6,
  400: COLORS.gray5,
  500: COLORS.gray4,
  600: COLORS.gray4,
  700: COLORS.gray3,
  800: COLORS.gray2,
  900: COLORS.gray1,
  950: PANEL,
}

/**
 * The palette of a workspace, for both UI libraries in the Studio (Sanity UI 4 through the theme,
 * Sanity UI 5 through its CSS variables). Sanity calls its accent hue "blue". Red and yellow stay
 * red and yellow: the site has neither, but an error in the Studio must stand out.
 */
export function studioPalette(accent: string) {
  return {
    black: COLORS.black,
    white: COLORS.white,
    gray: GRAY,
    blue: rampOf(accent),
    purple: rampOf(COLORS.codeNumber),
    magenta: rampOf(COLORS.codeNumber),
    red: rampOf('#ff7a6b'),
    orange: rampOf('#ffab70'),
    yellow: rampOf(COLORS.codeString),
    green: rampOf(COLORS.mint),
    cyan: rampOf(COLORS.codeFunction),
  }
}

export type StudioPalette = ReturnType<typeof studioPalette>
