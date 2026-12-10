import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler server: https://tabler.io/icons/icon/server
 * Drawn solid: its two stacked boxes are the main symbol, not a container.
 */
export const server = definePixelIcon({
  name: 'server',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        'aaaaa',
        'a.a.a',
        'aaaaa',
        'a.a.a',
        'aaaaa',
      ],
    },
    7: {
      rows: [
        '.aaaaa.',
        'a.a...a',
        '.aaaaa.',
        '.......',
        '.aaaaa.',
        'a.a...a',
        '.aaaaa.',
      ],
    },
    9: {
      rows: [
        '.aaaaaaa.',
        'a.......a',
        'a.a.....a',
        '.aaaaaaa.',
        '.........',
        '.aaaaaaa.',
        'a.......a',
        'a.a.....a',
        '.aaaaaaa.',
      ],
    },
    11: {
      rows: [
        '.aaaaaaaaa.',
        'a.........a',
        'a.a.......a',
        'a.........a',
        '.aaaaaaaaa.',
        '...........',
        '.aaaaaaaaa.',
        'a.........a',
        'a.a.......a',
        'a.........a',
        '.aaaaaaaaa.',
      ],
    },
  },
})
