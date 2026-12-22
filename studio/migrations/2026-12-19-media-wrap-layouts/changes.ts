/**
 * What the media-wrap-layouts migration changes in one document, as plain data so tests can check
 * it without a dataset.
 *
 * The site lays out every body image and video with the design system's MediaWrap: Left and Right
 * wrap the paragraphs after the media around it, Full width puts it on its own. Content migrated
 * from Wagtail was almost all Full width, and videos added before they had a Layout have none, so
 * nothing wrapped. This moves every Full-width or unset image and video in a blog post or project
 * body to the side, alternating down the body: the first media block Left, the second Right, the
 * third Left, and so on. Media already Left or Right keeps its side but still counts, so the
 * alternation runs through every image and video in the body.
 */

export type SideLayout = 'left' | 'right'

/** A body item as stored. Only images and videos are read. */
export interface BodyItem {
  _type: string
  _key?: string
  layout?: string | null
  [key: string]: unknown
}

export interface MigratedDocument {
  _id: string
  _type: string
  body?: BodyItem[] | null
}

export interface LayoutChange {
  /** The block's `_key`; undefined for a block without one, which is then found by `index`. */
  key?: string
  /** The block's position in `body`. */
  index: number
  layout: SideLayout
}

/** The document types whose bodies are changed. */
export const MIGRATED_TYPES = ['blogPost', 'project'] as const

/** The body blocks MediaWrap shows. */
export const MEDIA_TYPES = ['imageBlock', 'video'] as const

/**
 * Only documents that still have a Full-width or unset image or video in their body: a second run
 * finds none.
 */
export const MIGRATION_FILTER =
  'count(body[_type in ["imageBlock", "video"] && (!defined(layout) || layout == "fullwidth")]) > 0'

function isMedia(item: BodyItem | null | undefined): item is BodyItem {
  return Boolean(item) && (MEDIA_TYPES as readonly string[]).includes(item!._type)
}

function isSide(layout: unknown): layout is SideLayout {
  return layout === 'left' || layout === 'right'
}

/**
 * The layout to set on each Full-width or unset image and video in the document's body, in body
 * order. Empty when there is nothing to change (already migrated, or no media).
 */
export function mediaLayoutChanges(document: MigratedDocument): LayoutChange[] {
  const changes: LayoutChange[] = []
  let position = 0
  for (const [index, item] of (document.body ?? []).entries()) {
    if (!isMedia(item)) continue
    const layout: SideLayout = position % 2 === 0 ? 'left' : 'right'
    position++
    // Left or Right already: the editor chose that side.
    if (isSide(item.layout)) continue
    changes.push({key: item._key, index, layout})
  }
  return changes
}
