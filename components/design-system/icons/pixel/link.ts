import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler link: https://tabler.io/icons/icon/link
 */
export const link = definePixelIcon({
  name: 'link',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '...aaa.',
        '..a...a',
        '....a.a',
        '.a.a.a.',
        'a.a....',
        'a...a..',
        '.aaa...',
      ],
    },
    9: {
      rows: [
        '....aaa..',
        '...a...a.',
        '........a',
        '.....a..a',
        '.a..a..a.',
        'a..a.....',
        'a........',
        '.a...a...',
        '..aaa....',
      ],
    },
    11: {
      rows: [
        '.....aaaa..',
        '....a....a.',
        '..........a',
        '.......a..a',
        '.a....a...a',
        '.a...a...a.',
        'a...a....a.',
        'a..a.......',
        'a..........',
        '.a....a....',
        '..aaaa.....',
      ],
    },
  },
})
