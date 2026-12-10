import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler device-mobile: https://tabler.io/icons/icon/device-mobile
 */
export const deviceMobile = definePixelIcon({
  name: 'device-mobile',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.aaa.',
        '.a.a.',
        '.a.a.',
        '.a.a.',
        '.aaa.',
      ],
    },
    7: {
      rows: [
        '..aaa..',
        '.a...a.',
        '.a...a.',
        '.a...a.',
        '.a.a.a.',
        '.a...a.',
        '..aaa..',
      ],
    },
    9: {
      rows: [
        '...aaa...',
        '..a...a..',
        '..a...a..',
        '..a...a..',
        '..a...a..',
        '..a...a..',
        '..a.a.a..',
        '..a...a..',
        '...aaa...',
      ],
    },
    11: {
      rows: [
        '...aaaaa...',
        '..a.....a..',
        '..a.aaa.a..',
        '..a.....a..',
        '..a.....a..',
        '..a.....a..',
        '..a.....a..',
        '..a.....a..',
        '..a..a..a..',
        '..a.....a..',
        '...aaaaa...',
      ],
    },
  },
})
