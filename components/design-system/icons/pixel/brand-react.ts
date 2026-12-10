import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-react: https://tabler.io/icons/icon/brand-react
 * Rough spot from the handoff: reads as crude, and only the 9 and 11 masters are drawn.
 */
export const brandReact = definePixelIcon({
  name: 'brand-react',
  group: 'Tech logos',
  masters: {
    9: {
      rows: [
        '..a...a..',
        '..aa.aa..',
        '.aaaaaaa.',
        'a.a...a.a',
        'a...a...a',
        'a.a...a.a',
        '.aaaaaaa.',
        '..aa.aa..',
        '..a...a..',
      ],
    },
    11: {
      rows: [
        '..aa...aa..',
        '..a.a.a.a..',
        '..a..a..a..',
        '.aaaa.aaaa.',
        'a..a...a..a',
        'a....a....a',
        'a..a...a..a',
        '.aaaa.aaaa.',
        '..a..a..a..',
        '..a.a.a.a..',
        '..aa...aa..',
      ],
    },
  },
})
