import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler world: https://tabler.io/icons/icon/world
 * Drawn solid: a dithered globe is unreadable next to its own grid lines.
 */
export const world = definePixelIcon({
  name: 'world',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '.aaa.',
        'a.a.a',
        'aaaaa',
        'a.a.a',
        '.aaa.',
      ],
    },
    7: {
      rows: [
        '..aaa..',
        '.a.a.a.',
        'aaaaaaa',
        'a..a..a',
        'aaaaaaa',
        '.a.a.a.',
        '..aaa..',
      ],
    },
    9: {
      rows: [
        '..aaaaa..',
        '.a..a..a.',
        'a..a.a..a',
        'aaaaaaaaa',
        'a..a.a..a',
        'aaaaaaaaa',
        'a..a.a..a',
        '.a..a..a.',
        '..aaaaa..',
      ],
    },
    11: {
      rows: [
        '...aaaaa...',
        '..a..a..a..',
        '.a..a.a..a.',
        'aaaaaaaaaaa',
        'a..a...a..a',
        'a..a...a..a',
        'a..a...a..a',
        'aaaaaaaaaaa',
        '.a..a.a..a.',
        '..a..a..a..',
        '...aaaaa...',
      ],
    },
  },
})
