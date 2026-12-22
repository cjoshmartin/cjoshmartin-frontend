/**
 * Height of MediaWrap's media, in px.
 *
 * A video beside text (align "left" or "right") takes its own aspect ratio at the media width, so
 * the whole frame shows: an iPhone recording comes out tall, not cropped to a 220px box. Until the
 * video's size is known (aspect undefined), and for images and full-width videos, it is
 * `mediaHeight`.
 */
export function mediaWrapHeight({
  kind,
  align,
  width,
  mediaHeight,
  aspect,
}: {
  kind: 'image' | 'video'
  align: 'left' | 'right' | 'full'
  /** Media width in px. */
  width: number
  /** The mediaHeight prop. */
  mediaHeight: number
  /** The video's height divided by its width, once its metadata has loaded. */
  aspect?: number
}): number {
  if (kind !== 'video' || align === 'full' || !aspect || !Number.isFinite(aspect) || aspect <= 0) return mediaHeight
  return Math.round(width * aspect)
}

/** The tallest a landscape (or square) left or right image or video gets beside text, px. */
export const SIDE_MEDIA_MAX_HEIGHT = 400

/** The tallest a full-width landscape (or square) image gets, px: the cap full-width videos have (letterboxed). */
export const FULL_MEDIA_MAX_HEIGHT = 550

/**
 * Width of portrait media (taller than wide: phone screenshots, vertical videos), px, beside text
 * or full width. A phone screen is about 400pt wide, so its 17pt body text shows at about
 * 17 × 300 / 400 ≈ 13px here: just above the ~12px edge of readable. Narrower (185px, the 400px
 * height cap) made it about 8px.
 */
export const PORTRAIT_MEDIA_WIDTH = 300

/** The tallest portrait media gets, px, so a very tall image (a long scrolling capture) stays on screen. */
export const PORTRAIT_MEDIA_MAX_HEIGHT = 700

/**
 * Columns narrower than this (px) are phones. There, all left and right media shows full width
 * above its text (MEDIAWRAP): beside text, portrait media would be ~137px wide, its text
 * unreadable, and a small landscape image leaves a column too narrow for the words beside it.
 * Wider columns never stack portrait media; landscape media stacks when its text is short.
 */
export const STACK_MIN_COLUMN_WIDTH = 600

/**
 * On a wide column, the text beside landscape left or right media has to be at least this share of
 * the media's height, or the media goes full width instead (a one-line lead-in beside a tall image
 * would leave a gap).
 */
export const STACK_TEXT_RATIO = 0.5

/** A height / width ratio, if it's a usable one. */
function usableAspect(aspect: number | undefined): aspect is number {
  return aspect !== undefined && Number.isFinite(aspect) && aspect > 0
}

/** True for media taller than it is wide (aspect = height / width > 1), once its size is known. */
export function isPortrait(aspect: number | undefined): boolean {
  return usableAspect(aspect) && aspect > 1
}

/** Portrait media's width, px: PORTRAIT_MEDIA_WIDTH, or narrower if that would pass PORTRAIT_MEDIA_MAX_HEIGHT. */
function portraitWidth(aspect: number): number {
  return Math.min(PORTRAIT_MEDIA_WIDTH, Math.round(PORTRAIT_MEDIA_MAX_HEIGHT / aspect))
}

/** The widest left or right media gets, px, from its aspect: portrait at PORTRAIT_MEDIA_WIDTH, landscape at SIDE_MEDIA_MAX_HEIGHT tall. */
function sideCap(aspect: number): number {
  return isPortrait(aspect) ? portraitWidth(aspect) : Math.round(SIDE_MEDIA_MAX_HEIGHT / aspect)
}

/**
 * CSS width of left or right media: `mediaWidth` (a fraction of the column, or px), but no wider
 * than PORTRAIT_MEDIA_WIDTH for portrait media, or than makes landscape media SIDE_MEDIA_MAX_HEIGHT
 * tall. Without an aspect ratio (a video before its size is known, an image without
 * `mediaAspect`), just `mediaWidth`.
 */
export function sideMediaWidth(mediaWidth: number, aspect?: number): string | number {
  const base = mediaWidth <= 1 ? `${mediaWidth * 100}%` : mediaWidth
  if (!usableAspect(aspect)) return base
  const cap = sideCap(aspect)
  if (typeof base === 'number') return Math.min(base, cap)
  return `min(${base}, ${cap}px)`
}

/** Left or right media's width in px in a column `columnWidth` wide: sideMediaWidth, resolved. */
export function sideMediaPixels(columnWidth: number, mediaWidth: number, aspect?: number): number {
  const base = Math.round(mediaWidth <= 1 ? columnWidth * mediaWidth : mediaWidth)
  return usableAspect(aspect) ? Math.min(base, sideCap(aspect)) : base
}

/**
 * The widest full-width media gets, px: `maxWidth` (an image's own width, so it's never blown up),
 * and no wider than PORTRAIT_MEDIA_WIDTH for portrait media, or than makes landscape media
 * FULL_MEDIA_MAX_HEIGHT tall. Narrower media is centered. Undefined: no cap.
 */
export function fullMediaMaxWidth(maxWidth: number | undefined, aspect?: number): number | undefined {
  if (!usableAspect(aspect)) return maxWidth
  const cap = isPortrait(aspect) ? portraitWidth(aspect) : Math.round(FULL_MEDIA_MAX_HEIGHT / aspect)
  return maxWidth === undefined ? cap : Math.min(maxWidth, cap)
}

/**
 * True when left or right media should show full width with the text below it instead:
 * - on a phone (column under STACK_MIN_COLUMN_WIDTH): always;
 * - portrait media on a wider column: never;
 * - landscape media (or media whose size isn't known yet) on a wider column: when the text beside
 *   it fills less than STACK_TEXT_RATIO of its height.
 */
export function shouldStack({
  columnWidth,
  textHeight,
  mediaHeight,
  aspect,
}: {
  /** The wrap's width, px. */
  columnWidth: number
  /** Height of the text beside and below the media, px (as laid out beside it). */
  textHeight: number
  /** Height of the media and its caption, px. */
  mediaHeight: number
  /** The media's height / width, when known. */
  aspect?: number
}): boolean {
  if (columnWidth < STACK_MIN_COLUMN_WIDTH) return true
  if (isPortrait(aspect) || mediaHeight <= 0) return false
  return textHeight < mediaHeight * STACK_TEXT_RATIO
}
