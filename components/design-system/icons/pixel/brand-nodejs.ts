import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-nodejs: https://tabler.io/icons/icon/brand-nodejs
 */
export const brandNodejs = definePixelIcon({
  name: 'brand-nodejs',
  group: 'Tech logos',
  masters: {
    7: {
      rows: [
        '...a...',
        '.aa.aa.',
        'a.....a',
        'a.....a',
        'a.....a',
        '.aa.aa.',
        '...a...',
      ],
    },
    9: {
      phase: 1,
      rows: [
        '....b....',
        '..bb.bb..',
        '.b.aaa.b.',
        'b..a....b',
        'b..aaa..b',
        'b....a..b',
        '.b.aaa.b.',
        '..bb.bb..',
        '....b....',
      ],
    },
    11: {
      phase: 1,
      rows: [
        '.....b.....',
        '...bb.bb...',
        '.bb.....bb.',
        'b.aaa.aaa.b',
        'b...a.a...b',
        'b...a.aaa.b',
        'b...a...a.b',
        'b.aa..aaa.b',
        '.bb.....bb.',
        '...bb.bb...',
        '.....b.....',
      ],
    },
  },
})
