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
