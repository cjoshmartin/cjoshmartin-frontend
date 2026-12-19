import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler carousel-horizontal: https://tabler.io/icons/icon/carousel-horizontal
 * A slide between the edges of the slides on either side. All solid: the side slides are slides
 * too, not a container.
 */
export const carouselHorizontal = definePixelIcon({
  name: 'carousel-horizontal',
  group: 'Interface',
  masters: {
    7: {
      rows: [
        '.......',
        '..aaa..',
        'a.a.a.a',
        'a.a.a.a',
        'a.a.a.a',
        '..aaa..',
        '.......',
      ],
    },
    9: {
      rows: [
        '.........',
        '...aaa...',
        '..a...a..',
        'a.a...a.a',
        'a.a...a.a',
        'a.a...a.a',
        '..a...a..',
        '...aaa...',
        '.........',
      ],
    },
    11: {
      rows: [
        '...........',
        '...........',
        '....aaa....',
        'aa.a...a.aa',
        '.a.a...a.a.',
        '.a.a...a.a.',
        '.a.a...a.a.',
        'aa.a...a.aa',
        '....aaa....',
        '...........',
        '...........',
      ],
    },
  },
})
