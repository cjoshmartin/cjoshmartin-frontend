import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler brand-python: https://tabler.io/icons/icon/brand-python
 * Rough spot from the handoff: reads as crude, and only the 9 and 11 masters are drawn.
 */
export const brandPython = definePixelIcon({
  name: 'brand-python',
  group: 'Tech logos',
  masters: {
    9: {
      rows: [
        '...aaa...',
        '..a.a.a..',
        '.aaaa.aa.',
        'a.....a.a',
        'a..aaa..a',
        'a.a.....a',
        '.aa.aaaa.',
        '..a.a.a..',
        '...aaa...',
      ],
    },
    11: {
      rows: [
        '....aaa....',
        '...a...a...',
        '...a.a.aaa.',
        '.aaaaa.a..a',
        'a......a..a',
        'a...aaa...a',
        'a..a......a',
        'a..a.aaaaa.',
        '.aaa.a.a...',
        '...a...a...',
        '....aaa....',
      ],
    },
  },
})
