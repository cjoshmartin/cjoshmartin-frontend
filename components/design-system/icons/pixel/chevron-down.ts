import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler chevron-down: https://tabler.io/icons/icon/chevron-down
 */
export const chevronDown = definePixelIcon({
  name: 'chevron-down',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '.....',
        'a...a',
        '.a.a.',
        '..a..',
        '.....',
      ],
    },
    7: {
      rows: [
        '.......',
        '.......',
        '.a...a.',
        '..a.a..',
        '...a...',
        '.......',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.........',
        '.........',
        '.a.....a.',
        '..a...a..',
        '...a.a...',
        '....a....',
        '.........',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '...........',
        '.a.......a.',
        '..a.....a..',
        '...a...a...',
        '....a.a....',
        '.....a.....',
        '...........',
        '...........',
        '...........',
      ],
    },
  },
})
