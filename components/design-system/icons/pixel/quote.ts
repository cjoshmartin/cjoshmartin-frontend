import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler quote: https://tabler.io/icons/icon/quote
 */
export const quote = definePixelIcon({
  name: 'quote',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '.....',
        'aa.aa',
        '.a..a',
        'a..a.',
        '.....',
      ],
    },
    7: {
      rows: [
        '.......',
        'aaa.aaa',
        'a.a.a.a',
        'aaa.aaa',
        '..a...a',
        '.a...a.',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.aa...aa.',
        'a..a.a..a',
        'a..a.a..a',
        '.aaa..aaa',
        '...a....a',
        '..a....a.',
        '.a....a..',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '.aaa...aaa.',
        'a...a.a...a',
        'a...a.a...a',
        '.aaaa..aaaa',
        '....a.....a',
        '....a.....a',
        '...a.....a.',
        '..a.....a..',
        '...........',
        '...........',
      ],
    },
  },
})
