import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler plus: https://tabler.io/icons/icon/plus
 */
export const plus = definePixelIcon({
  name: 'plus',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '..a..',
        '..a..',
        'aaaaa',
        '..a..',
        '..a..',
      ],
    },
    7: {
      rows: [
        '.......',
        '...a...',
        '...a...',
        '.aaaaa.',
        '...a...',
        '...a...',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '....a....',
        '....a....',
        '....a....',
        '.aaaaaaa.',
        '....a....',
        '....a....',
        '....a....',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '.aaaaaaaaa.',
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '...........',
      ],
    },
  },
})
