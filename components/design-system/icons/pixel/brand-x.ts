import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-x: https://tabler.io/icons/icon/brand-x
 */
export const brandX = definePixelIcon({
  name: 'brand-x',
  group: 'Social',
  masters: {
    5: {
      rows: [
        'aa..a',
        'a.a..',
        '.a.a.',
        '..a.a',
        'a..aa',
      ],
    },
    7: {
      rows: [
        'aa....a',
        'a.a..a.',
        '.a.a...',
        '..a.a..',
        '...a.a.',
        '.a..a.a',
        'a....aa',
      ],
    },
    9: {
      rows: [
        'aa......a',
        'a.a....a.',
        '.a.a..a..',
        '..a.a....',
        '...a.a...',
        '....a.a..',
        '..a..a.a.',
        '.a....a.a',
        'a......aa',
      ],
    },
    11: {
      rows: [
        'aa........a',
        'a.a......a.',
        '.a.a....a..',
        '..a.a..a...',
        '...a.a.....',
        '....a.a....',
        '.....a.a...',
        '...a..a.a..',
        '..a....a.a.',
        '.a......a.a',
        'a........aa',
      ],
    },
  },
})
