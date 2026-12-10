import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler bug: https://tabler.io/icons/icon/bug
 */
export const bug = definePixelIcon({
  name: 'bug',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.aaa.',
        'aaaaa',
        '.a.a.',
        'aa.aa',
        '.aaa.',
      ],
    },
    7: {
      rows: [
        '..aaa..',
        '.aaaaa.',
        'aa...aa',
        '.a...a.',
        'aa...aa',
        '.a...a.',
        '..aaa..',
      ],
    },
    9: {
      rows: [
        '...aaa...',
        'a.a...a.a',
        '.aaaaaaa.',
        '.a.....a.',
        'aa..a..aa',
        '.a..a..a.',
        '.a..a..a.',
        'a.a...a.a',
        '...aaa...',
      ],
    },
    11: {
      rows: [
        '...........',
        'a...aaa...a',
        '.a.a...a.a.',
        '..aaaaaaa..',
        '..a.....a..',
        '..a..a..a..',
        'aaa..a..aaa',
        '..a..a..a..',
        '.a.a...a.a.',
        'a...aaa...a',
        '...........',
      ],
    },
  },
})
