import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler file: https://tabler.io/icons/icon/file
 * Drawn solid: the sheet is the main symbol, not a container.
 */
export const file = definePixelIcon({
  name: 'file',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'aaa..',
        'a.aa.',
        'a..a.',
        'a..a.',
        'aaaa.',
      ],
    },
    7: {
      rows: [
        '.aaa...',
        'a..aa..',
        'a..aaa.',
        'a....a.',
        'a....a.',
        'a....a.',
        '.aaaa..',
      ],
    },
    9: {
      rows: [
        '..aaaa...',
        '.a...aa..',
        '.a...aaa.',
        '.a.....a.',
        '.a.....a.',
        '.a.....a.',
        '.a.....a.',
        '.a.....a.',
        '..aaaaa..',
      ],
    },
    11: {
      rows: [
        '..aaaaa....',
        '.a....aa...',
        '.a....a.a..',
        '.a....aaaa.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '..aaaaaaa..',
      ],
    },
  },
})
