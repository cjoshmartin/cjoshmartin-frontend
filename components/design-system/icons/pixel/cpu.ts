import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler cpu: https://tabler.io/icons/icon/cpu
 */
export const cpu = definePixelIcon({
  name: 'cpu',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.a.a.',
        'aaaaa',
        '.a.a.',
        'aaaaa',
        '.a.a.',
      ],
    },
    7: {
      phase: 1,
      rows: [
        '..a.a..',
        '.bbbbb.',
        'ab...ba',
        '.b.a.b.',
        'ab...ba',
        '.bbbbb.',
        '..a.a..',
      ],
    },
    9: {
      phase: 1,
      rows: [
        '...a.a...',
        '...a.a...',
        '..bbbbb..',
        'aab...baa',
        '..b.a.b..',
        'aab...baa',
        '..bbbbb..',
        '...a.a...',
        '...a.a...',
      ],
    },
    11: {
      phase: 1,
      rows: [
        '...a.a.a...',
        '...a.a.a...',
        '..bbbbbbb..',
        'aab.....baa',
        '..b.aaa.b..',
        'aab.a.a.baa',
        '..b.aaa.b..',
        'aab.....baa',
        '..bbbbbbb..',
        '...a.a.a...',
        '...a.a.a...',
      ],
    },
  },
})
