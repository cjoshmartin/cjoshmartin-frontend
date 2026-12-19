import { FULL_MEDIA_MAX_HEIGHT, isPortrait, PORTRAIT_MEDIA_MAX_HEIGHT } from '../content/mediaHeight.ts'

/*
 * Layout rules of ImageCarousel (CAROUSEL, docs/carousel-spec.md), kept out of the component so
 * they can be tested without a browser.
 *  - Images per view, by the column's width: up to 3 from 900px, up to 2 from 600px, 1 below
 *    (phones), and never more than the carousel has. The browser applies it with container
 *    queries (carouselSlideClass), so the server renders the right layout.
 *  - Frames: every image sits whole in a frame of the same size, as tall as the tallest image at
 *    the slide's width, at most 700px when any image is portrait (PORTRAIT_MEDIA_MAX_HEIGHT) and
 *    550px otherwise (FULL_MEDIA_MAX_HEIGHT), like a full-width image in MediaWrap.
 */

/** Column widths (px) from which the carousel shows more than one image, widest first. */
export const CAROUSEL_BREAKPOINTS = [
  { minWidth: 900, perView: 3 },
  { minWidth: 600, perView: 2 },
] as const

/** Images shown at once on a column `columnWidth` px wide, for a carousel of `count` images. */
export function carouselPerView(columnWidth: number, count: number): number {
  const rule = CAROUSEL_BREAKPOINTS.find((b) => columnWidth >= b.minWidth)?.perView ?? 1
  return Math.max(1, Math.min(rule, count))
}

/**
 * Tailwind classes of one slide: its share of the row at each container width. Written out in
 * full so Tailwind finds them. The carousel's root is the container (`@container`).
 */
export function carouselSlideClass(count: number): string {
  if (count >= 3) return 'basis-full @min-[600px]:basis-1/2 @min-[900px]:basis-1/3'
  if (count === 2) return 'basis-full @min-[600px]:basis-1/2'
  return 'basis-full'
}

/**
 * Tailwind classes that hide the arrows and counter where every image fits (on the server too,
 * before the carousel measures): from 600px for 2 images, from 900px for 3.
 */
export function carouselControlsHiddenClass(count: number): string {
  if (count <= 1) return 'hidden'
  if (count === 2) return '@min-[600px]:hidden'
  if (count === 3) return '@min-[900px]:hidden'
  return ''
}

/** The frames' height / width: the tallest image's. Unknown or broken sizes count as 3:4 landscape. */
export function carouselFrameAspect(aspects: number[]): number {
  const usable = aspects.filter((a) => Number.isFinite(a) && a > 0)
  return usable.length ? Math.max(...usable) : 0.75
}

/** The frames' greatest height in px: 700 when any image is portrait, else 550. */
export function carouselFrameMaxHeight(aspects: number[]): number {
  return aspects.some((a) => isPortrait(a)) ? PORTRAIT_MEDIA_MAX_HEIGHT : FULL_MEDIA_MAX_HEIGHT
}

/**
 * The counter: "2 / 5" when one image shows, "1–3 / 5" when several do. `inView` holds the
 * indexes of the images in view (any order); empty before the carousel has measured.
 */
export function carouselPosition(inView: readonly number[], count: number): string {
  if (inView.length === 0) return `1 / ${count}`
  const first = Math.min(...inView) + 1
  const last = Math.max(...inView) + 1
  return first === last ? `${first} / ${count}` : `${first}–${last} / ${count}`
}
