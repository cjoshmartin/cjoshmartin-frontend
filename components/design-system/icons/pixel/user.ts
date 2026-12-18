import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler user: https://tabler.io/icons/icon/user
 */
export const user = definePixelIcon({
  name: 'user',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '..aaa..',
        '.a...a.',
        '..aaa..',
        '.......',
        '.aaaaa.',
        'a.....a',
        'a.....a',
      ],
    },
    9: {
      rows: [
        '...aaa...',
        '..a...a..',
        '..a...a..',
        '...aaa...',
        '.........',
        '.........',
        '..aaaaa..',
        '.a.....a.',
        '.a.....a.',
      ],
    },
    11: {
      rows: [
        '....aaa....',
        '...a...a...',
        '...a...a...',
        '...a...a...',
        '....aaa....',
        '...........',
        '...........',
        '...aaaaa...',
        '..a.....a..',
        '..a.....a..',
        '..a.....a..',
      ],
    },
  },
})
