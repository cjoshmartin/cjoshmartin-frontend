import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler copy: https://tabler.io/icons/icon/copy
 */
export const copy = definePixelIcon({
  name: 'copy',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'bbb..',
        'b.b..',
        'bbaaa',
        '..a.a',
        '..aaa',
      ],
    },
    7: {
      rows: [
        'bbbbb..',
        'b...b..',
        'b..aaa.',
        'b.a...a',
        'bba...a',
        '..a...a',
        '...aaa.',
      ],
    },
    9: {
      rows: [
        'bbbbbb...',
        'b....b...',
        'b....b...',
        'b...aaaa.',
        'b..a....a',
        'bbba....a',
        '...a....a',
        '...a....a',
        '....aaaa.',
      ],
    },
    11: {
      rows: [
        'bbbbbbb....',
        'b.....b....',
        'b.....b....',
        'b.....b....',
        'b....aaaaa.',
        'b...a.....a',
        'bbbba.....a',
        '....a.....a',
        '....a.....a',
        '....a.....a',
        '.....aaaaa.',
      ],
    },
  },
})
