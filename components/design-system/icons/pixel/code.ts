import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler code: https://tabler.io/icons/icon/code
 */
export const code = definePixelIcon({
  name: 'code',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.....',
        '.a.a.',
        'a...a',
        '.a.a.',
        '.....',
      ],
    },
    7: {
      rows: [
        '.......',
        '....a..',
        '.a.a.a.',
        'a..a..a',
        '.a.a.a.',
        '..a....',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.....a...',
        '..a.a.a..',
        '.a..a..a.',
        'a...a...a',
        '.a..a..a.',
        '..a.a.a..',
        '...a.....',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '......a....',
        '......a....',
        '..a...a.a..',
        '.a...a...a.',
        'a....a....a',
        '.a...a...a.',
        '..a.a...a..',
        '....a......',
        '....a......',
        '...........',
      ],
    },
  },
})
