import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler database: https://tabler.io/icons/icon/database
 */
export const database = definePixelIcon({
  name: 'database',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.aaa.',
        'a...a',
        'aaaaa',
        'a...a',
        '.aaa.',
      ],
    },
    7: {
      rows: [
        '.aaaaa.',
        'a.....a',
        'aaaaaaa',
        'a.....a',
        'aaaaaaa',
        'a.....a',
        '.aaaaa.',
      ],
    },
    9: {
      rows: [
        '..aaaaa..',
        'aa.....aa',
        'a.aaaaa.a',
        'a.......a',
        'aa.....aa',
        'a.aaaaa.a',
        'a.......a',
        'aa.....aa',
        '..aaaaa..',
      ],
    },
    11: {
      rows: [
        '..aaaaaaa..',
        'aa.......aa',
        'a.aaaaaaa.a',
        'a.........a',
        'a.........a',
        'aa.......aa',
        'a.aaaaaaa.a',
        'a.........a',
        'a.........a',
        'aa.......aa',
        '..aaaaaaa..',
      ],
    },
  },
})
