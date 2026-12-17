import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler box: https://tabler.io/icons/icon/box
 * Drawn solid: the box is the main symbol, not a container.
 */
export const box = definePixelIcon({
  name: 'box',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '...a...',
        '.aa.aa.',
        'aa...aa',
        'a.aaa.a',
        'a..a..a',
        '.aaaaa.',
        '...a...',
      ],
    },
    9: {
      rows: [
        '....a....',
        '..aa.aa..',
        'aa.....aa',
        'a.aa.aa.a',
        'a...a...a',
        'a...a...a',
        'aa..a..aa',
        '..aaaaa..',
        '....a....',
      ],
    },
    11: {
      rows: [
        '.....a.....',
        '...aa.aa...',
        '.aa.....aa.',
        '.a.aa.aa.a.',
        '.a...a...a.',
        '.a...a...a.',
        '.a...a...a.',
        '.a...a...a.',
        '.aa..a..aa.',
        '...aaaaa...',
        '.....a.....',
      ],
    },
  },
})
