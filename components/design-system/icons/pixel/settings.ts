import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler settings: https://tabler.io/icons/icon/settings
 */
export const settings = definePixelIcon({
  name: 'settings',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'a.a.a',
        '.aaa.',
        'aa.aa',
        '.aaa.',
        'a.a.a',
      ],
    },
    7: {
      rows: [
        '.a.a.a.',
        'a.aaa.a',
        '.a...a.',
        'aa...aa',
        '.a...a.',
        'a.aaa.a',
        '.a.a.a.',
      ],
    },
    9: {
      rows: [
        '...aaa...',
        '.a.a.a.a.',
        '..a...a..',
        'aa..a..aa',
        'a..a.a..a',
        'aa..a..aa',
        '..a...a..',
        '.a.a.a.a.',
        '...aaa...',
      ],
    },
    11: {
      rows: [
        '....aaa....',
        '.aa.a.a.aa.',
        '.a.aa.aa.a.',
        '..a.....a..',
        'aaa.aaa.aaa',
        'a...a.a...a',
        'aaa.aaa.aaa',
        '..a.....a..',
        '.a.aa.aa.a.',
        '.aa.a.a.aa.',
        '....aaa....',
      ],
    },
  },
})
