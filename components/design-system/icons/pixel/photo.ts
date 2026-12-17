import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler photo: https://tabler.io/icons/icon/photo
 * The frame is dithered; the sun and the mountains are solid.
 */
export const photo = definePixelIcon({
  name: 'photo',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        'bbbbbbb',
        'b.....b',
        'b...a.b',
        'b.a...b',
        'ba.a.ab',
        'b...a.b',
        'bbbbbbb',
      ],
    },
    9: {
      rows: [
        'bbbbbbbbb',
        'b.......b',
        'b....a..b',
        'b..a....b',
        'b.a.a...b',
        'ba...a.ab',
        'b.....a.b',
        'b.......b',
        'bbbbbbbbb',
      ],
    },
    11: {
      rows: [
        'bbbbbbbbbbb',
        'b.........b',
        'b......aa.b',
        'b......aa.b',
        'b...a.....b',
        'b..a.a....b',
        'b.a...a.a.b',
        'ba.....a.ab',
        'b.........b',
        'b.........b',
        'bbbbbbbbbbb',
      ],
    },
  },
})
