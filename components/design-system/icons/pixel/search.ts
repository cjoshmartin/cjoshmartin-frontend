import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler search: https://tabler.io/icons/icon/search
 */
export const search = definePixelIcon({
  name: 'search',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '.aa..',
        'a..a.',
        'a..a.',
        '.aaa.',
        '....a',
      ],
    },
    7: {
      rows: [
        '.aaa...',
        'a...a..',
        'a...a..',
        'a...a..',
        '.aaa...',
        '....aa.',
        '.....aa',
      ],
    },
    9: {
      rows: [
        '..aaa....',
        '.a...a...',
        'a.....a..',
        'a.....a..',
        'a.....a..',
        '.a...a...',
        '..aaa.a..',
        '.......a.',
        '........a',
      ],
    },
    11: {
      rows: [
        '...aaa.....',
        '..a...a....',
        '.a.....a...',
        'a.......a..',
        'a.......a..',
        'a.......a..',
        '.a.....a...',
        '..a...aa...',
        '...aaa..a..',
        '.........a.',
        '..........a',
      ],
    },
  },
})
