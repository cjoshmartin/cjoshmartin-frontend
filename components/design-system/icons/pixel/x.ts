import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler x: https://tabler.io/icons/icon/x
 */
export const x = definePixelIcon({
  name: 'x',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'a...a',
        '.a.a.',
        '..a..',
        '.a.a.',
        'a...a',
      ],
    },
    7: {
      rows: [
        '.......',
        '.a...a.',
        '..a.a..',
        '...a...',
        '..a.a..',
        '.a...a.',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.a.....a.',
        '..a...a..',
        '...a.a...',
        '....a....',
        '...a.a...',
        '..a...a..',
        '.a.....a.',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '.a.......a.',
        '..a.....a..',
        '...a...a...',
        '....a.a....',
        '.....a.....',
        '....a.a....',
        '...a...a...',
        '..a.....a..',
        '.a.......a.',
        '...........',
      ],
    },
  },
})
