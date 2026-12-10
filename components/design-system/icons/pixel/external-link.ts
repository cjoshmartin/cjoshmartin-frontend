import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler external-link: https://tabler.io/icons/icon/external-link
 */
export const externalLink = definePixelIcon({
  name: 'external-link',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        '..aaa',
        'bb.aa',
        'b.a.a',
        'b..b.',
        'bbbb.',
      ],
    },
    7: {
      rows: [
        '....aaa',
        'bbb..aa',
        'b...a.a',
        'b..a...',
        'b....b.',
        'b....b.',
        'bbbbbb.',
      ],
    },
    9: {
      rows: [
        '.....aaaa',
        '.......aa',
        'bbbb..a.a',
        'b....a..a',
        'b...a....',
        'b.....b..',
        'b.....b..',
        'b.....b..',
        'bbbbbbb..',
      ],
    },
    11: {
      rows: [
        '......aaaaa',
        '.........aa',
        'bbbbb...a.a',
        'b......a..a',
        'b.....a...a',
        'b....a.....',
        'b.......b..',
        'b.......b..',
        'b.......b..',
        'b.......b..',
        'bbbbbbbbb..',
      ],
    },
  },
})
