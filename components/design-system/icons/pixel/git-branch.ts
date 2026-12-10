import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler git-branch: https://tabler.io/icons/icon/git-branch
 */
export const gitBranch = definePixelIcon({
  name: 'git-branch',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        'a...a',
        'a...a',
        'a..a.',
        'aaa..',
        'a....',
      ],
    },
    7: {
      rows: [
        '.a...a.',
        'a.a.a.a',
        '.a...a.',
        '.a..a..',
        '.aaa...',
        'a.a....',
        '.a.....',
      ],
    },
    9: {
      rows: [
        '.a.....a.',
        'a.a...a.a',
        '.a.....a.',
        '.a.....a.',
        '.a....a..',
        '.aaaaa...',
        '.a.......',
        'a.a......',
        '.a.......',
      ],
    },
    11: {
      rows: [
        '.a.......a.',
        'a.a.....a.a',
        '.a.......a.',
        '.a.......a.',
        '.a.......a.',
        '.a......a..',
        '.a....aa...',
        '.aaaaa.....',
        '.a.........',
        'a.a........',
        '.a.........',
      ],
    },
  },
})
