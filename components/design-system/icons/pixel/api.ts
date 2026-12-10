import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler api: https://tabler.io/icons/icon/api
 * Only the 9 and 11 masters are drawn: the letters cannot read at 5 or 7.
 */
export const api = definePixelIcon({
  name: 'api',
  group: 'Tech',
  masters: {
    9: {
      rows: [
        '.........',
        '.........',
        'aaa.aaa.a',
        'a.a.a.a.a',
        'aaa.aaa.a',
        'a.a.a...a',
        'a.a.a...a',
        '.........',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '...........',
        'aaa.aaa.aaa',
        'a.a.a.a..a.',
        'aaa.aaa..a.',
        'a.a.a....a.',
        'a.a.a...aaa',
        '...........',
        '...........',
        '...........',
      ],
    },
  },
})
