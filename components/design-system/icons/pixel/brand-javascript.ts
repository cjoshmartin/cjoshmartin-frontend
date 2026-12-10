import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-javascript: https://tabler.io/icons/icon/brand-javascript
 */
export const brandJavascript = definePixelIcon({
  name: 'brand-javascript',
  group: 'Tech logos',
  masters: {
    7: {
      rows: [
        '.......',
        'aaa.aaa',
        '..a.a..',
        '..a.aaa',
        '..a...a',
        'aa..aaa',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.........',
        '.aaa.aaa.',
        '...a.a...',
        '...a.aaa.',
        '...a...a.',
        '.aa..aaa.',
        '.........',
        '.........',
      ],
    },
    11: {
      phase: 1,
      rows: [
        'bbbbbbbbbbb',
        'b.........b',
        'b.aaa.aaa.b',
        'b...a.a...b',
        'b...a.aaa.b',
        'b...a...a.b',
        'b.aa..aaa.b',
        '.b.......b.',
        '..bb...bb..',
        '....b.b....',
        '.....b.....',
      ],
    },
  },
})
