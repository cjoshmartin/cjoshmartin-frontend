import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler users: https://tabler.io/icons/icon/users
 */
export const users = definePixelIcon({
  name: 'users',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '.aa..a.',
        'a..a..a',
        'a..a..a',
        '.aa..a.',
        '.......',
        'aaaa.aa',
        'a..a..a',
      ],
    },
    9: {
      rows: [
        '..aa..a..',
        '.a..a..a.',
        '.a..a..a.',
        '..aa..a..',
        '.........',
        '.aaaa..a.',
        'a....a..a',
        'a....a..a',
        'a....a..a',
      ],
    },
    11: {
      rows: [
        '..aaa..aa..',
        '.a...a...a.',
        '.a...a...a.',
        '.a...a...a.',
        '..aaa..aa..',
        '...........',
        '.aaaaa..aa.',
        'a.....a...a',
        'a.....a...a',
        'a.....a...a',
        'a.....a...a',
      ],
    },
  },
})
