import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler chevron-left: https://tabler.io/icons/icon/chevron-left
 */
export const chevronLeft = definePixelIcon({
  name: 'chevron-left',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '...a.',
        '..a..',
        '.a...',
        '..a..',
        '...a.',
      ],
    },
    7: {
      rows: [
        '.......',
        '....a..',
        '...a...',
        '..a....',
        '...a...',
        '....a..',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.....a...',
        '....a....',
        '...a.....',
        '..a......',
        '...a.....',
        '....a....',
        '.....a...',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '.......a...',
        '......a....',
        '.....a.....',
        '....a......',
        '...a.......',
        '....a......',
        '.....a.....',
        '......a....',
        '.......a...',
        '...........',
      ],
    },
  },
})
