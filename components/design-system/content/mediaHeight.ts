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

/** The tallest a left or right image or video gets beside text, px. */
export const SIDE_MEDIA_MAX_HEIGHT = 400

/** The tallest a full-width image gets, px: the same cap full-width videos have (letterboxed). */
export const FULL_MEDIA_MAX_HEIGHT = 550

/**
 * Below this column width (px), left and right media always wrap: on a phone the text beside the
 * media fills it, so only wider columns fall back to full width.
 */
export const STACK_MIN_COLUMN_WIDTH = 600

/**
 * The text beside left or right media has to be at least this share of the media's height, or the
 * media goes full width instead (a short lead-in beside a tall phone screenshot would leave a gap).
 */
export const STACK_TEXT_RATIO = 0.5

/** A height / width ratio, if it's a usable one. */
function usableAspect(aspect: number | undefined): aspect is number {
  return aspect !== undefined && Number.isFinite(aspect) && aspect > 0
}

/**
 * CSS width of left or right media: `mediaWidth` (a fraction of the column, or px), but never so
 * wide that the media is taller than SIDE_MEDIA_MAX_HEIGHT. Without an aspect ratio (a video before
 * its size is known, an image without `mediaAspect`), just `mediaWidth`.
 */
export function sideMediaWidth(mediaWidth: number, aspect?: number): string | number {
  const base = mediaWidth <= 1 ? `${mediaWidth * 100}%` : mediaWidth
  if (!usableAspect(aspect)) return base
  const cap = Math.round(SIDE_MEDIA_MAX_HEIGHT / aspect)
  if (typeof base === 'number') return Math.min(base, cap)
  return `min(${base}, ${cap}px)`
}

/** Left or right media's width in px in a column `columnWidth` wide: sideMediaWidth, resolved. */
export function sideMediaPixels(columnWidth: number, mediaWidth: number, aspect?: number): number {
  const base = Math.round(mediaWidth <= 1 ? columnWidth * mediaWidth : mediaWidth)
  return usableAspect(aspect) ? Math.min(base, Math.round(SIDE_MEDIA_MAX_HEIGHT / aspect)) : base
}

/**
 * The widest a full-width image gets, px: `maxWidth` (its own width, so it's never blown up), and
 * no wider than makes it FULL_MEDIA_MAX_HEIGHT tall. Narrower images are centered. Undefined: no cap.
 */
export function fullMediaMaxWidth(maxWidth: number | undefined, aspect?: number): number | undefined {
  if (!usableAspect(aspect)) return maxWidth
  const cap = Math.round(FULL_MEDIA_MAX_HEIGHT / aspect)
  return maxWidth === undefined ? cap : Math.min(maxWidth, cap)
}

/**
 * True when left or right media should show full width with the text below it instead: the column
 * is wide enough (not a phone) and the text beside the media fills less than STACK_TEXT_RATIO of
 * its height.
 */
export function shouldStack({
  columnWidth,
  textHeight,
  mediaHeight,
}: {
  /** The wrap's width, px. */
  columnWidth: number
  /** Height of the text beside and below the media, px (as laid out beside it). */
  textHeight: number
  /** Height of the media and its caption, px. */
  mediaHeight: number
}): boolean {
  if (columnWidth < STACK_MIN_COLUMN_WIDTH || mediaHeight <= 0) return false
  return textHeight < mediaHeight * STACK_TEXT_RATIO
}
