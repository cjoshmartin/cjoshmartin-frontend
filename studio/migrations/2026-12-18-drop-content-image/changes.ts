/**
 * What the drop-content-image migration changes in one document (REP-240, phase 4), as plain data
 * so tests can check it without a dataset.
 *
 * Projects show their Content image on `/projects` and as the page header. To keep that, the
 * Content image is copied over the Preview image (with its crop, focus point, alt text and
 * caption) before the field is removed. Blog posts only lose the field: none of them use it.
 */

/** An image field as stored: the asset reference, plus crop, hotspot, alt text and caption. */
export interface StoredImage {
  _type?: string
  asset?: {_ref?: string; _type?: string}
  alt?: string
  [key: string]: unknown
}

export interface MigratedDocument {
  _id: string
  _type: string
  contentImage?: StoredImage
  previewImage?: StoredImage
}

export interface ContentImageChanges {
  /** The new Preview image, or undefined to leave it as it is. */
  previewImage?: StoredImage
  /** Always true: the Content image is removed. */
  unsetContentImage: true
}

/** The document types that had the field. */
export const MIGRATED_TYPES = ['project', 'blogPost'] as const

/** Only documents that still have the field: a second run finds none. */
export const MIGRATION_FILTER = 'defined(contentImage)'

function hasAsset(image: StoredImage | undefined): image is StoredImage {
  return Boolean(image?.asset?._ref)
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * The changes for one document, or undefined when it has no Content image (already migrated).
 * A project's Content image replaces its Preview image. If the Content image has no alt text, the
 * Preview image's alt text stays. A Content image without an uploaded image is only removed.
 */
export function contentImageChanges(document: MigratedDocument): ContentImageChanges | undefined {
  const {contentImage, previewImage} = document
  if (contentImage === undefined || contentImage === null) return undefined
  if (document._type !== 'project' || !hasAsset(contentImage)) return {unsetContentImage: true}

  const alt = hasText(contentImage.alt) ? contentImage.alt : previewImage?.alt
  const copy: StoredImage = {...contentImage, _type: previewImage?._type ?? contentImage._type}
  if (hasText(alt)) copy.alt = alt
  else delete copy.alt
  return {previewImage: copy, unsetContentImage: true}
}
