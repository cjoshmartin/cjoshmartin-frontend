import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-aws: https://tabler.io/icons/icon/brand-aws
 * Rough spot from the handoff: the smile only, no lettering. Worth redrawing.
 */
export const brandAws = definePixelIcon({
  name: 'brand-aws',
  group: 'Tech logos',
  masters: {
    7: {
      rows: [
        '.......',
        '.......',
        'a......',
        '.a...aa',
        '..aaa.a',
        '.......',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.........',
        '.........',
        'a........',
        '.a.....aa',
        '..aaaaa.a',
        '.........',
        '.........',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '...........',
        '...........',
        'a..........',
        '.a.......aa',
        '..aa...aa.a',
        '....aaa....',
        '...........',
        '...........',
        '...........',
      ],
    },
  },
})
