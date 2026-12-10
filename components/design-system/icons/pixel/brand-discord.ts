import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-discord: https://tabler.io/icons/icon/brand-discord
 */
export const brandDiscord = definePixelIcon({
  name: 'brand-discord',
  group: 'Social',
  masters: {
    5: {
      rows: [
        '.aaa.',
        'a...a',
        'aa.aa',
        'a...a',
        '.a.a.',
      ],
    },
    7: {
      rows: [
        '.......',
        '.a...a.',
        'a.aaa.a',
        'a.....a',
        'a.a.a.a',
        'a.....a',
        '.aaaaa.',
      ],
    },
    9: {
      rows: [
        '.........',
        '.aa...aa.',
        'a..aaa..a',
        'a.......a',
        'a.a...a.a',
        'a.a...a.a',
        'a.......a',
        'a..aaa..a',
        '.aa...aa.',
      ],
    },
    11: {
      rows: [
        '...........',
        '..aa...aa..',
        '.a..aaa..a.',
        '.a.......a.',
        'a.........a',
        'a..a...a..a',
        'a..a...a..a',
        'a.........a',
        'a..aaaaa..a',
        '.aa.....aa.',
        '...........',
      ],
    },
  },
})
