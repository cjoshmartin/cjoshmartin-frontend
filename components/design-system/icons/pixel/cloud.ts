import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler cloud: https://tabler.io/icons/icon/cloud
 */
export const cloud = definePixelIcon({
  name: 'cloud',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.....',
        '.aa..',
        'a..aa',
        'a...a',
        '.aaa.',
      ],
    },
    7: {
      rows: [
        '.......',
        '..aa...',
        '.a..aa.',
        'a.....a',
        'a.....a',
        '.aaaaa.',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.........',
        '...aaa...',
        '.aa...a..',
        'a......a.',
        'a.......a',
        'a.......a',
        '.aaaaaaa.',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '....aaa....',
        '...a...a...',
        '.aa.....aa.',
        'a.........a',
        'a.........a',
        'a.........a',
        '.aaaaaaaaa.',
        '...........',
        '...........',
      ],
    },
  },
})
