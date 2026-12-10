import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-instagram: https://tabler.io/icons/icon/brand-instagram
 */
export const brandInstagram = definePixelIcon({
  name: 'brand-instagram',
  group: 'Social',
  masters: {
    5: {
      rows: [
        'bbbbb',
        'b..ab',
        'b.a.b',
        'b...b',
        'bbbbb',
      ],
    },
    7: {
      rows: [
        'bbbbbbb',
        'b....ab',
        'b.aaa.b',
        'b.a.a.b',
        'b.aaa.b',
        'b.....b',
        'bbbbbbb',
      ],
    },
    9: {
      rows: [
        'bbbbbbbbb',
        'b......ab',
        'b..aaa..b',
        'b.a...a.b',
        'b.a...a.b',
        'b.a...a.b',
        'b..aaa..b',
        'b.......b',
        'bbbbbbbbb',
      ],
    },
    11: {
      rows: [
        'bbbbbbbbbbb',
        'b.........b',
        'b.......a.b',
        'b...aaa...b',
        'b..a...a..b',
        'b..a...a..b',
        'b..a...a..b',
        'b...aaa...b',
        'b.........b',
        'b.........b',
        'bbbbbbbbbbb',
      ],
    },
  },
})
