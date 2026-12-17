import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler player-play: https://tabler.io/icons/icon/player-play
 */
export const playerPlay = definePixelIcon({
  name: 'player-play',
  group: 'Interface',
  masters: {
    5: {
      rows: [
        'aa...',
        'a.aa.',
        'a...a',
        'a.aa.',
        'aa...',
      ],
    },
    7: {
      rows: [
        '.aa....',
        '.a.aa..',
        '.a...a.',
        '.a....a',
        '.a...a.',
        '.a.aa..',
        '.aa....',
      ],
    },
    9: {
      rows: [
        '.aa......',
        '.a.aa....',
        '.a...aa..',
        '.a.....a.',
        '.a......a',
        '.a.....a.',
        '.a...aa..',
        '.a.aa....',
        '.aa......',
      ],
    },
    11: {
      rows: [
        '.aa........',
        '.a.aa......',
        '.a...aa....',
        '.a.....aa..',
        '.a.......a.',
        '.a........a',
        '.a.......a.',
        '.a.....aa..',
        '.a...aa....',
        '.a.aa......',
        '.aa........',
      ],
    },
  },
})
