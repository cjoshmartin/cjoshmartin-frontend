import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler terminal: https://tabler.io/icons/icon/terminal
 */
export const terminal = definePixelIcon({
  name: 'terminal',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        'a....',
        '.a...',
        '..a..',
        '.a...',
        'a..aa',
      ],
    },
    7: {
      rows: [
        '.......',
        'a......',
        '.a.....',
        '..a....',
        '.a.....',
        'a..aaaa',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        'a........',
        '.a.......',
        '..a......',
        '...a.....',
        '..a......',
        '.a.......',
        'a....aaaa',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        'a..........',
        '.a.........',
        '..a........',
        '...a.......',
        '....a......',
        '...a.......',
        '..a........',
        '.a.........',
        'a.....aaaaa',
        '...........',
      ],
    },
  },
})
