import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler mail: https://tabler.io/icons/icon/mail
 */
export const mail = definePixelIcon({
  name: 'mail',
  group: 'Social',
  masters: {
    5: {
      rows: [
        '.....',
        'aaaaa',
        'aa.aa',
        'a.a.a',
        'aaaaa',
      ],
    },
    7: {
      rows: [
        '.......',
        'bbbbbbb',
        'ba...ab',
        'b.a.a.b',
        'b..a..b',
        'bbbbbbb',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        'bbbbbbbbb',
        'ba.....ab',
        'b.a...a.b',
        'b..a.a..b',
        'b...a...b',
        'b.......b',
        'bbbbbbbbb',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        'bbbbbbbbbbb',
        'ba.......ab',
        'b.a.....a.b',
        'b..a...a..b',
        'b...a.a...b',
        'b....a....b',
        'b.........b',
        'b.........b',
        'bbbbbbbbbbb',
        '...........',
      ],
    },
  },
})
