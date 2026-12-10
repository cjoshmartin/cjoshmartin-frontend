import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-github: https://tabler.io/icons/icon/brand-github
 */
export const brandGithub = definePixelIcon({
  name: 'brand-github',
  group: 'Social',
  masters: {
    5: {
      rows: [
        'a...a',
        'aaaaa',
        'a...a',
        '.aaa.',
        '.a.a.',
      ],
    },
    7: {
      rows: [
        'a.....a',
        'aaaaaaa',
        'a.....a',
        'a.....a',
        '.a...a.',
        'a.a.a..',
        '.aa.a..',
      ],
    },
    9: {
      rows: [
        '.a.....a.',
        '.aaaaaaa.',
        'a.......a',
        'a.......a',
        'a.......a',
        '.a.....a.',
        '..a...a..',
        'a.a...a..',
        '.aa...a..',
      ],
    },
    11: {
      rows: [
        '.a.......a.',
        '.aaa...aaa.',
        '.a..aaa..a.',
        'a.........a',
        'a.........a',
        'a.........a',
        '.a.......a.',
        '..aa...aa..',
        'a..a...a...',
        '.aaa...a...',
        '...a...a...',
      ],
    },
  },
})
