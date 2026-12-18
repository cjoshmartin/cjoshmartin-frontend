import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler chevron-right: https://tabler.io/icons/icon/chevron-right
 */
export const chevronRight = definePixelIcon({
  name: 'chevron-right',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '.a...',
        '..a..',
        '...a.',
        '..a..',
        '.a...',
      ],
    },
    7: {
      rows: [
        '.......',
        '..a....',
        '...a...',
        '....a..',
        '...a...',
        '..a....',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '...a.....',
        '....a....',
        '.....a...',
        '......a..',
        '.....a...',
        '....a....',
        '...a.....',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...a.......',
        '....a......',
        '.....a.....',
        '......a....',
        '.......a...',
        '......a....',
        '.....a.....',
        '....a......',
        '...a.......',
        '...........',
      ],
    },
  },
})
