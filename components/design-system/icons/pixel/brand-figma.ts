import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-figma: https://tabler.io/icons/icon/brand-figma
 * Rough spot from the handoff: reads as crude, and only the 9 and 11 masters are drawn.
 */
export const brandFigma = definePixelIcon({
  name: 'brand-figma',
  group: 'Tech logos',
  masters: {
    9: {
      rows: [
        '..aaaa...',
        '.a..a..a.',
        '..aaaaa..',
        '.a..a..a.',
        '.a..a..a.',
        '..aaaaa..',
        '.a..a....',
        '.a..a....',
        '..aa.....',
      ],
    },
    11: {
      rows: [
        '..aaaaaa...',
        '.a...a..a..',
        '.a...a..a..',
        '..aaaaaaa..',
        '.a...a...a.',
        '.a...a...a.',
        '.a...a...a.',
        '..aaaaaaa..',
        '.a...a.....',
        '.a...a.....',
        '..aaa......',
      ],
    },
  },
})
