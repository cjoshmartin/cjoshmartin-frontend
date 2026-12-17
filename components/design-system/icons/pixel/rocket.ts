import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler rocket: https://tabler.io/icons/icon/rocket
 */
export const rocket = definePixelIcon({
  name: 'rocket',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '...aaaa',
        '..a...a',
        'aa..a.a',
        'aa...a.',
        '..aaa..',
        'a..aa..',
        'aa.....',
      ],
    },
    9: {
      rows: [
        '....aaaaa',
        '...a....a',
        '..a..a..a',
        'aa..a.a.a',
        'a.a..a.a.',
        'aaa...a..',
        '...aaa...',
        '.a.a.a...',
        'aa.aaa...',
      ],
    },
    11: {
      rows: [
        '......aaaaa',
        '.....a....a',
        '....a..a..a',
        '.aaa..a.a.a',
        'a.a....a..a',
        'a.a......a.',
        'aaaa....a..',
        '....a..a...',
        '.aa..aaa...',
        'a.a.a..a...',
        'aaa.aaa....',
      ],
    },
  },
})
