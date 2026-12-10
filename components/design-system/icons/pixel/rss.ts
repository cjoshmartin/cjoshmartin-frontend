import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler rss: https://tabler.io/icons/icon/rss
 */
export const rss = definePixelIcon({
  name: 'rss',
  group: 'Social',
  masters: {
    5: {
      rows: [
        'aaa..',
        '...a.',
        'aa..a',
        '..a.a',
        'a.a.a',
      ],
    },
    7: {
      rows: [
        'aaa....',
        '...a...',
        '....a..',
        'aa...a.',
        '..a...a',
        '...a..a',
        'a..a..a',
      ],
    },
    9: {
      rows: [
        'aa.......',
        '..aa.....',
        '....a....',
        'aa...a...',
        '..a...a..',
        '...a...a.',
        '....a..a.',
        'aa...a..a',
        'aa...a..a',
      ],
    },
    11: {
      rows: [
        'aaa........',
        '...aa......',
        '.....a.....',
        '......a....',
        'aa.....a...',
        '..a.....a..',
        '...a.....a.',
        '....a....a.',
        '.....a....a',
        'aa....a...a',
        'aa....a...a',
      ],
    },
  },
})
