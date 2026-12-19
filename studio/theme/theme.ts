import {buildTheme, type RootTheme} from '@sanity/ui/theme'

import {studioPalette} from './palette.ts'
import {ACCENTS, MONO_FAMILY, type StudioWorkspace} from './tokens.ts'

/** One value for both of Sanity's color schemes: the Studio only has a dark look. */
const both = <const Value extends string>(value: Value): [Value, Value] => [value, value]

const DEFAULT_THEME = buildTheme().v2!
const DEFAULT_FONTS = DEFAULT_THEME.font

/** Every text role in IBM Plex Mono, at Sanity's own sizes. */
const FONTS = {
  code: {...DEFAULT_FONTS.code, family: MONO_FAMILY},
  // Sanity's headings start at 700 and go up to 900, which IBM Plex Mono doesn't have.
  heading: {
    ...DEFAULT_FONTS.heading,
    family: MONO_FAMILY,
    weights: {regular: 600, medium: 700, semibold: 700, bold: 700},
  },
  label: {
    ...DEFAULT_FONTS.label,
    family: MONO_FAMILY,
    weights: {regular: 500, medium: 600, semibold: 600, bold: 700},
  },
  text: {...DEFAULT_FONTS.text, family: MONO_FAMILY},
}

/** Text of disabled buttons and menu items: gray, but still readable. Sanity's is almost black. */
const DISABLED = {
  fg: both('gray/500'),
  icon: both('gray/500'),
  muted: {fg: both('gray/500')},
}

/**
 * The theme of a workspace: black page, IBM Plex Mono, square corners, one accent. Built with
 * Sanity UI's own builder and not with @sanity/themer, which shifts the colors it is given.
 */
export function studioTheme(workspace: StudioWorkspace): RootTheme {
  const theme = buildTheme({
    palette: studioPalette(ACCENTS[workspace]),
    font: FONTS,
    radius: [0, 0, 0, 0, 0, 0, 0],
    card: {...DEFAULT_THEME.card, shadow: {outline: 1}},
    color: {
      base: {
        '*': {
          accent: {fg: both('blue/400')},
          focusRing: both('gray/500'),
          link: {fg: both('blue/400')},
          muted: {fg: both('gray/400')},
          // Menus and dialogs are black on black: their outline is what sets them apart.
          shadow: {outline: both('gray/700')},
        },
        'default': {
          bg: both('black'),
          fg: both('gray/200'),
          muted: {bg: both('gray/950'), fg: both('gray/400')},
        },
        'transparent': {bg: both('gray/950')},
      },
      button: {
        default: {
          // The main button: solid accent with black text, one step darker on hover.
          '*': {
            '*': {icon: both('black'), muted: {fg: both('black')}},
            'hovered': {bg: both('500')},
            'pressed': {bg: both('600')},
            'selected': {bg: both('400')},
            'disabled': {_blend: both('screen'), bg: both('gray/900'), ...DISABLED},
          },
        },
        ghost: {'*': {'*': {border: both('800')}, 'disabled': DISABLED}},
        bleed: {'*': {disabled: DISABLED}},
      },
      input: {
        '*': {
          '*': {border: both('gray/700'), placeholder: both('gray/600')},
          'hovered': {border: both('gray/500')},
          'readOnly': {border: both('gray/800')},
        },
        'invalid': {'*': {border: both('500')}},
      },
      selectable: {
        '*': {
          hovered: {bg: both('gray/900')},
          pressed: {bg: both('gray/800')},
          // Second lines and icons of a selected row: solid black, not Sanity's 70% black.
          selected: {
            icon: both('black'),
            muted: {fg: both('black')},
          },
          disabled: DISABLED,
        },
      },
      // The code editor's colors, as close to the site's code blocks as Sanity's names allow.
      // Keywords are mint in both workspaces, as on the site, not the workspace's accent.
      syntax: {
        atrule: both('green/400'),
        attrName: both('cyan/400'),
        attrValue: both('yellow/400'),
        attribute: both('yellow/400'),
        boolean: both('purple/400'),
        builtin: both('cyan/400'),
        class: both('cyan/300'),
        className: both('cyan/300'),
        comment: both('gray/400'),
        constant: both('purple/400'),
        function: both('cyan/400'),
        keyword: both('green/400'),
        number: both('purple/400'),
        operator: both('gray/300'),
        property: both('cyan/300'),
        punctuation: both('gray/300'),
        string: both('yellow/400'),
        tag: both('cyan/300'),
        variable: both('gray/200'),
      },
    },
  })

  // Sanity can still switch to its light scheme (the Appearance menu, the Dashboard, the system
  // setting). Both schemes are the dark one, so nothing turns white.
  return {
    ...theme,
    color: {...theme.color, light: theme.color.dark},
    v2: theme.v2 && {...theme.v2, color: {...theme.v2.color, light: theme.v2.color.dark}},
  }
}
