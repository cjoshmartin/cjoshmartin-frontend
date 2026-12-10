import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler device-laptop: https://tabler.io/icons/icon/device-laptop
 */
export const deviceLaptop = definePixelIcon({
  name: 'device-laptop',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '.aaa.',
        '.a.a.',
        '.aaa.',
        '.....',
        'aaaaa',
      ],
    },
    7: {
      rows: [
        '.......',
        '.aaaaa.',
        '.a...a.',
        '.a...a.',
        '.aaaaa.',
        '.......',
        'aaaaaaa',
      ],
    },
    9: {
      rows: [
        '.........',
        '.aaaaaaa.',
        '.a.....a.',
        '.a.....a.',
        '.a.....a.',
        '.aaaaaaa.',
        '.........',
        'aaaaaaaaa',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '.aaaaaaaaa.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.aaaaaaaaa.',
        '...........',
        'aaaaaaaaaaa',
        '...........',
      ],
    },
  },
})
