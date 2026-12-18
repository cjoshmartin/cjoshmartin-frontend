import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler menu-2: https://tabler.io/icons/icon/menu-2
 */
export const menu2 = definePixelIcon({
  name: 'menu-2',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'aaaaa',
        '.....',
        'aaaaa',
        '.....',
        'aaaaa',
      ],
    },
    7: {
      rows: [
        '.......',
        '.aaaaa.',
        '.......',
        '.aaaaa.',
        '.......',
        '.aaaaa.',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '.aaaaaaa.',
        '.........',
        '.........',
        '.aaaaaaa.',
        '.........',
        '.........',
        '.aaaaaaa.',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '.aaaaaaaaa.',
        '...........',
        '...........',
        '.aaaaaaaaa.',
        '...........',
        '...........',
        '.aaaaaaaaa.',
        '...........',
        '...........',
      ],
    },
  },
})
