/*
 * Image dimensions without a request: Sanity image asset ids are `image-<sha1>-<width>x<height>-<format>`
 * (a stable format documented by Sanity). Kept free of app imports so unit tests can load it.
 */
import type { ImageUrlBuilder } from '@sanity/image-url'

export interface ImageDimensions {
  width: number
  height: number
}

/** The fractions an editor cropped off each side in the Studio (all image fields have hotspot: true). */
export interface ImageCrop {
  top?: number | null
  bottom?: number | null
  left?: number | null
  right?: number | null
}

/** Width and height of the original upload, read from the asset id. */
export function assetDimensions(assetRef: string): ImageDimensions {
  const match = /^image-[a-zA-Z0-9]+-(\d+)x(\d+)-[a-z0-9]+$/.exec(assetRef)
  if (!match) {
    throw new Error(`Unexpected Sanity image asset id: ${assetRef}`)
  }
  return { width: Number(match[1]), height: Number(match[2]) }
}

/** A rectangle of the original upload, in pixels. */
export interface ImageRect extends ImageDimensions {
  left: number
  top: number
}

/**
 * The editor's crop in pixels (the whole image when nothing is cropped). `@sanity/image-url` turns
 * the crop into `rect=left,top,width,height` with exactly this rounding: it rounds the left and top
 * offsets first, then the remaining width and height.
 */
export function cropRect(assetRef: string, crop?: ImageCrop | null): ImageRect {
  const { width, height } = assetDimensions(assetRef)
  const left = Math.round((crop?.left ?? 0) * width)
  const top = Math.round((crop?.top ?? 0) * height)
  return {
    left,
    top,
    width: Math.round(width - (crop?.right ?? 0) * width - left),
    height: Math.round(height - (crop?.bottom ?? 0) * height - top),
  }
}

/**
 * Width and height of the image the URL builder delivers: the original minus the editor's crop,
 * the pixel size of the cropped image before any resize.
 */
export function croppedDimensions(assetRef: string, crop?: ImageCrop | null): ImageDimensions {
  const { width, height } = cropRect(assetRef, crop)
  return { width, height }
}

/**
 * The size of `dimensions` scaled down to at most `maxWidth` wide (never up), keeping the aspect
 * ratio to within a pixel. This is the size a URL asks for with `sizedTo`, not a prediction of the
 * CDN: given only `w` and `fit=max`, the CDN picks the height itself, and its rounding is not
 * documented (it can be a pixel off, more for very narrow crops, and it can even change the width).
 */
export function fitWidth(dimensions: ImageDimensions, maxWidth: number): ImageDimensions {
  const { width, height } = dimensions
  if (width <= maxWidth) {
    return { width, height }
  }
  return { width: maxWidth, height: Math.max(1, Math.round((height * maxWidth) / width)) }
}

/**
 * A square PNG of `size` pixels: the editor's crop (`rect`), scaled to fit and padded to a square
 * with `background` (`fit=fill`), so nothing more is cut off. The rect must be passed: given a
 * width and a height without one, `@sanity/image-url` crops the image to their aspect ratio itself
 * (around the hotspot), and the CDN would then have nothing to pad.
 */
export function paddedSquare<T extends ImageUrlBuilder>(builder: T, rect: ImageRect, size: number, background: string): T {
  return builder
    .rect(rect.left, rect.top, rect.width, rect.height)
    .width(size)
    .height(size)
    .fit('fill')
    .bg(background)
    .format('png')
}

/**
 * Asks the CDN for exactly `size`: `w` and `h` with `fit=crop`, which the image API documents as
 * filling the requested size exactly, so `size` is the pixel size that is delivered. With a size
 * from `fitWidth`, the requested aspect ratio differs from the crop's only by the rounding of the
 * height to whole pixels; @sanity/image-url trims the crop rect (around the hotspot) by that much
 * to match it, so nothing is distorted, and a crop no wider than the maximum is delivered as is.
 */
export function sizedTo<T extends ImageUrlBuilder>(builder: T, size: ImageDimensions): T {
  return builder.width(size.width).height(size.height).fit('crop')
}
