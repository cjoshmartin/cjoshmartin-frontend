import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler alert-triangle: https://tabler.io/icons/icon/alert-triangle
 * Drawn solid: a dither drops every other diagonal pixel, so the triangle would not hold.
 */
export const alertTriangle = definePixelIcon({
  name: 'alert-triangle',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '...a...',
        '..a.a..',
        '..a.a..',
        '.a.a.a.',
        '.a...a.',
        'a..a..a',
        'aaaaaaa',
      ],
    },
    9: {
      rows: [
        '....a....',
        '...a.a...',
        '...a.a...',
        '..a...a..',
        '..a.a.a..',
        '.a..a..a.',
        '.a.....a.',
        'a...a...a',
        'aaaaaaaaa',
      ],
    },
    11: {
      rows: [
        '.....a.....',
        '....a.a....',
        '....a.a....',
        '...a...a...',
        '...a.a.a...',
        '..a..a..a..',
        '..a..a..a..',
        '.a.......a.',
        '.a...a...a.',
        'a.........a',
        'aaaaaaaaaaa',
      ],
    },
  },
})
