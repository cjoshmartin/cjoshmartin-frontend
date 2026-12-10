import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler git-commit: https://tabler.io/icons/icon/git-commit
 */
export const gitCommit = definePixelIcon({
  name: 'git-commit',
  group: 'Tech',
  masters: {
    5: {
      rows: [
        '..a..',
        '.aaa.',
        '.a.a.',
        '.aaa.',
        '..a..',
      ],
    },
    7: {
      rows: [
        '...a...',
        '..aaa..',
        '.a...a.',
        '.a...a.',
        '.a...a.',
        '..aaa..',
        '...a...',
      ],
    },
    9: {
      rows: [
        '....a....',
        '....a....',
        '...aaa...',
        '..a...a..',
        '..a...a..',
        '..a...a..',
        '...aaa...',
        '....a....',
        '....a....',
      ],
    },
    11: {
      rows: [
        '.....a.....',
        '.....a.....',
        '.....a.....',
        '....aaa....',
        '...a...a...',
        '...a...a...',
        '...a...a...',
        '....aaa....',
        '.....a.....',
        '.....a.....',
        '.....a.....',
      ],
    },
  },
})
