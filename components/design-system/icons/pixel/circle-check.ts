import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler circle-check: https://tabler.io/icons/icon/circle-check
 */
export const circleCheck = definePixelIcon({
  name: 'circle-check',
  group: 'Interface',
  masters: {
    5: {
      phase: 1,
      rows: [
        '.bbb.',
        'b...b',
        'ba.ab',
        'b.a.b',
        '.bbb.',
      ],
    },
    7: {
      rows: [
        '..bbb..',
        '.b...b.',
        'b....ab',
        'b.a.a.b',
        'b..a..b',
        '.b...b.',
        '..bbb..',
      ],
    },
    9: {
      rows: [
        '...bbb...',
        '.bb...bb.',
        '.b.....b.',
        'b.....a.b',
        'b..a.a..b',
        'b...a...b',
        '.b.....b.',
        '.bb...bb.',
        '...bbb...',
      ],
    },
    11: {
      rows: [
        '....bbb....',
        '..bb...bb..',
        '.b.......b.',
        '.b.......b.',
        'b.......a.b',
        'b..a...a..b',
        'b...a.a...b',
        '.b...a...b.',
        '.b.......b.',
        '..bb...bb..',
        '....bbb....',
      ],
    },
  },
})
