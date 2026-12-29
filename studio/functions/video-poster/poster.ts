/**
 * How a poster is made from an MP4 (POSTER_VERSION in trigger.ts): ffmpeg's `thumbnail` filter
 * picks the most representative of the first THUMBNAIL_FRAMES frames (so not a black first frame
 * or a fade), scaled to fit POSTER_MAX_DIMENSION px on its longer side, saved as a JPEG without
 * metadata. A video shorter than that uses the best of the frames it has.
 */

/** Frames the `thumbnail` filter chooses from: about 2 s at 30 fps. */
export const THUMBNAIL_FRAMES = 60

/** The poster's longer side at most, px: sharp enough for the editor and the picker. */
export const POSTER_MAX_DIMENSION = 960

/** JPEG quality for ffmpeg's mjpeg encoder (2 best … 31 worst). */
export const JPEG_QUALITY = 3

export const POSTER_MIME_TYPE = 'image/jpeg'

/** ffmpeg arguments that write the poster of `input` (a path or URL) to `output`. */
export function posterFfmpegArgs(input: string, output: string): string[] {
  const max = POSTER_MAX_DIMENSION
  return [
    '-hide_banner',
    '-nostdin',
    '-loglevel',
    'error',
    '-i',
    input,
    '-map',
    '0:v:0',
    '-an',
    '-sn',
    '-dn',
    '-vf',
    `thumbnail=${THUMBNAIL_FRAMES},scale=w='min(iw,${max})':h='min(ih,${max})':force_original_aspect_ratio=decrease:force_divisible_by=2`,
    '-frames:v',
    '1',
    '-map_metadata',
    '-1',
    '-q:v',
    String(JPEG_QUALITY),
    '-f',
    'image2',
    '-y',
    output,
  ]
}

/** The poster's filename: the MP4's name with `-poster.jpg`, or the asset id when it has none. */
export function posterFilename(originalFilename: string | undefined, assetId: string): string {
  const base = (originalFilename ?? '').replace(/\.[^./\\]+$/, '').trim() || assetId
  return `${base}-poster.jpg`
}
