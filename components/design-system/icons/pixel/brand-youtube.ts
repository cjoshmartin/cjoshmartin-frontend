import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-youtube: https://tabler.io/icons/icon/brand-youtube
 */
export const brandYoutube = definePixelIcon({
  name: 'brand-youtube',
  group: 'Social',
  masters: {
    5: {
      phase: 1,
      rows: [
        'bbbbb',
        'b.a.b',
        'b.aab',
        'b.a.b',
        'bbbbb',
      ],
    },
    7: {
      rows: [
        '.......',
        'bbbbbbb',
        'b.a...b',
        'b.aa..b',
        'b.a...b',
        'bbbbbbb',
        '.......',
      ],
    },
    9: {
      phase: 1,
      rows: [
        '.........',
        'bbbbbbbbb',
        'b..a....b',
        'b..aa...b',
        'b..aaa..b',
        'b..aa...b',
        'b..a....b',
        'bbbbbbbbb',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        'bbbbbbbbbbb',
        'b.........b',
        'b...a.....b',
        'b...aa....b',
        'b...a.a...b',
        'b...aa....b',
        'b...a.....b',
        'b.........b',
        'bbbbbbbbbbb',
        '...........',
      ],
    },
  },
})
