import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-nextjs: https://tabler.io/icons/icon/brand-nextjs
 */
export const brandNextjs = definePixelIcon({
  name: 'brand-nextjs',
  group: 'Tech logos',
  masters: {
    7: {
      rows: [
        '.......',
        '.a...a.',
        '.aa..a.',
        '.a.a.a.',
        '.a..aa.',
        '.a...a.',
        '.......',
      ],
    },
    9: {
      rows: [
        '..bbbbb..',
        '.b.....b.',
        'b.a...a.b',
        'b.aa..a.b',
        'b.a.a.a.b',
        'b.a..aa.b',
        'b.a...a.b',
        '.b.....b.',
        '..bbbbb..',
      ],
    },
    11: {
      rows: [
        '...bbbbb...',
        '.bb.....bb.',
        '.b.......b.',
        'b..a...a..b',
        'b..aa..a..b',
        'b..a.a.a..b',
        'b..a..aa..b',
        'b..a...a..b',
        '.b.......b.',
        '.bb.....bb.',
        '...bbbbb...',
      ],
    },
  },
})
