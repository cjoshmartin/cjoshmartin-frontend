import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler arrow-right: https://tabler.io/icons/icon/arrow-right
 */
export const arrowRight = definePixelIcon({
  name: 'arrow-right',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '..a..',
        '...a.',
        'aaaaa',
        '...a.',
        '..a..',
      ],
    },
    7: {
      rows: [
        '...a...',
        '....a..',
        '.....a.',
        'aaaaaaa',
        '.....a.',
        '....a..',
        '...a...',
      ],
    },
    9: {
      rows: [
        '....a....',
        '.....a...',
        '......a..',
        '.......a.',
        'aaaaaaaaa',
        '.......a.',
        '......a..',
        '.....a...',
        '....a....',
      ],
    },
    11: {
      rows: [
        '.....a.....',
        '......a....',
        '.......a...',
        '........a..',
        '.........a.',
        'aaaaaaaaaaa',
        '.........a.',
        '........a..',
        '.......a...',
        '......a....',
        '.....a.....',
      ],
    },
  },
})
