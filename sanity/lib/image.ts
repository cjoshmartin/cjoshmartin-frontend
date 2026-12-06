import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'

import { dataset, projectId } from '@/sanity/env'
import { croppedDimensions, cropRect, fitWidth, paddedSquare, sizedTo, type ImageDimensions } from '@/sanity/lib/imageDimensions'

export type { ImageDimensions }

const builder = createImageUrlBuilder({ projectId, dataset })

/** Image URL builder for any image field shape TypeGen produces (crop and hotspot are applied). */
export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

/** An image field as stored: an asset reference plus optional crop, hotspot and alt text. */
export interface SanityImageValue {
  asset?: { _ref: string } | null
  crop?: { top?: number; bottom?: number; left?: number; right?: number } | null
  hotspot?: { x?: number; y?: number; width?: number; height?: number } | null
  alt?: string | null
}

/** An image field that is known to have an asset. */
export type SanityImageWithAsset = SanityImageValue & { asset: { _ref: string } }

export function hasAsset<T extends SanityImageValue>(
  image: T | null | undefined,
): image is T & { asset: { _ref: string } } {
  return Boolean(image?.asset?._ref)
}

/**
 * Width and height of the image `urlFor(image)` delivers, which applies the editor's crop. Image
 * asset ids are `image-<sha1>-<width>x<height>-<format>`, a stable format documented by Sanity, so
 * the original dimensions can be read without dereferencing the asset document; the crop is then
 * applied the way `@sanity/image-url` applies it.
 */
export function getImageDimensions(image: SanityImageWithAsset): ImageDimensions {
  return croppedDimensions(image.asset._ref, image.crop)
}

/**
 * URL of the image scaled down to at most `maxWidth` pixels wide (never scaled up), in the best
 * format the browser accepts. It asks for exactly `scaledDimensions(image, maxWidth)` (width and
 * height), so the delivered image always has the size the `<img>` attributes state. Animated GIFs
 * stay animated through the image pipeline.
 */
export function imageUrl(image: SanityImageWithAsset, maxWidth: number): string {
  return sizedTo(urlFor(image), scaledDimensions(image, maxWidth)).auto('format').url()
}

/** Width and height of `imageUrl(image, maxWidth)`, for `<img width height>` attributes. */
export function scaledDimensions(image: SanityImageWithAsset, maxWidth: number): ImageDimensions {
  return fitWidth(getImageDimensions(image), maxWidth)
}

/**
 * A square PNG of `size` pixels for an icon: the picture (with the editor's crop) is scaled to fit
 * and padded to a square with `background`, so nothing is cut off. The padding is transparent
 * unless a background is given (an AARRGGBB or RRGGBB hex colour).
 */
export function squareIconUrl(image: SanityImageWithAsset, size: number, background = '00000000'): string {
  return paddedSquare(urlFor(image), cropRect(image.asset._ref, image.crop), size, background).url()
}

/** The original file on the Sanity CDN, for components that hand the URL to next/image. */
export function originalImageUrl(image: SanityImageWithAsset): string {
  return urlFor(image).url()
}

export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

/**
 * Open Graph image: a 1200x630 crop around the hotspot, pinned to JPEG because social crawlers
 * do not reliably accept the AVIF/WebP that `auto=format` would return.
 */
export function ogImageUrl(image: SanityImageWithAsset): string {
  return urlFor(image)
    .width(OG_IMAGE_WIDTH)
    .height(OG_IMAGE_HEIGHT)
    .fit('crop')
    .format('jpg')
    .url()
}

/** Open Graph image of a page: the URL, its size and the image's alt text (lib/seo.ts `PageImage`). */
export function ogImage(image: SanityImageWithAsset): { url: string; width: number; height: number; alt?: string } {
  return {
    url: ogImageUrl(image),
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt: image.alt?.trim() || undefined,
  }
}

/** Aspect ratios Google recommends for an article's structured-data images: 16:9, 4:3 and 1:1. */
const STRUCTURED_DATA_SIZES: [number, number][] = [
  [1200, 675],
  [1200, 900],
  [1200, 1200],
]

/** Structured-data images of an article: 1200px-wide JPEG crops around the hotspot, widest first. */
export function structuredDataImageUrls(image: SanityImageWithAsset): string[] {
  return STRUCTURED_DATA_SIZES.map(([width, height]) =>
    urlFor(image).width(width).height(height).fit('crop').format('jpg').url(),
  )
}

/** A person's photo for structured data: a square JPEG crop around the hotspot. */
export function personImageUrl(image: SanityImageWithAsset): string {
  return urlFor(image).width(800).height(800).fit('crop').format('jpg').url()
}
