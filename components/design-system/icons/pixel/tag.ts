import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler tag: https://tabler.io/icons/icon/tag
 */
export const tag = definePixelIcon({
  name: 'tag',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'aaa..',
        'a..a.',
        'a...a',
        '.a.a.',
        '..a..',
      ],
    },
    7: {
      rows: [
        '.aaa...',
        'a...a..',
        'a.a..a.',
        'a.....a',
        '.a...a.',
        '..a.a..',
        '...a...',
      ],
    },
    9: {
      rows: [
        '.aaaa....',
        'a....a...',
        'a.a...a..',
        'a......a.',
        'a.......a',
        '.a.....a.',
        '..a...a..',
        '...a.a...',
        '....a....',
      ],
    },
    11: {
      rows: [
        '.aaaaa.....',
        'a.....a....',
        'a.aa...a...',
        'a.aa....a..',
        'a........a.',
        'a.........a',
        '.a.......a.',
        '..a.....a..',
        '...a...a...',
        '....a.a....',
        '.....a.....',
      ],
    },
  },
})
