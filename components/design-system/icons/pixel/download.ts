import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler download: https://tabler.io/icons/icon/download
 */
export const download = definePixelIcon({
  name: 'download',
  group: 'Interface',
  masters: {
    5: {
      phase: 1,
      rows: [
        '..a..',
        'a.a.a',
        '.aaa.',
        'b.a.b',
        'bbbbb',
      ],
    },
    7: {
      rows: [
        '...a...',
        '...a...',
        '.a.a.a.',
        '..aaa..',
        'b..a..b',
        'b.....b',
        'bbbbbbb',
      ],
    },
    9: {
      rows: [
        '....a....',
        '....a....',
        '....a....',
        '.a..a..a.',
        '..a.a.a..',
        '...aaa...',
        'b...a...b',
        'b.......b',
        'bbbbbbbbb',
      ],
    },
    11: {
      rows: [
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '.a...a...a.',
        '..a..a..a..',
        '...a.a.a...',
        '....aaa....',
        'b....a....b',
        'b.........b',
        'bbbbbbbbbbb',
      ],
    },
  },
})
