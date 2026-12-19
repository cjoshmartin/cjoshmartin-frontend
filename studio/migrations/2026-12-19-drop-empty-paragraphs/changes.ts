/**
 * What the drop-empty-paragraphs migration changes in one document, as plain data so tests can check
 * it without a dataset.
 *
 * Content migrated from Wagtail kept the empty paragraphs its editor left between blocks, mostly
 * around images and videos. They add a gap of nothing to the page, and RichText wraps a left or
 * right image around them as if they were text. This removes every empty paragraph from blog post
 * and project bodies. A paragraph is empty when it is a plain block (not a list item or heading)
 * whose children are all text spans with no text at all. A heading, a list item, a block with any
 * text (even a space), or a block with anything other than a text span (an inline object) is kept.
 * In production every empty paragraph is a block with one span of "" (63 of them, December 2026).
 */

/** A text span as stored. */
export interface Span {
  _type: string
  text?: string | null
  [key: string]: unknown
}

/** A body item as stored. Only text blocks are read. */
export interface BodyItem {
  _type: string
  _key?: string
  style?: string | null
  listItem?: string | null
  children?: Span[] | null
  [key: string]: unknown
}

export interface MigratedDocument {
  _id: string
  _type: string
  body?: BodyItem[] | null
}

/** A paragraph to remove: its `_key`, or for a block without one, its position in `body`. */
export interface EmptyParagraph {
  key?: string
  index: number
}

/** The document types whose bodies are cleaned. */
export const MIGRATED_TYPES = ['blogPost', 'project'] as const

/**
 * Only documents that still have a paragraph with no text: a second run finds none. `pt::text`
 * joins a block's span text (it skips inline objects, so a block holding only one matches here and
 * is then kept by `isEmptyParagraph`).
 */
export const MIGRATION_FILTER =
  'count(body[_type == "block" && !defined(listItem) && (!defined(style) || style == "normal") && length(pt::text(@)) == 0]) > 0'

/** True for a plain paragraph with no text in it (empty spans, or no children at all). */
export function isEmptyParagraph(item: BodyItem | null | undefined): boolean {
  if (!item || item._type !== 'block' || item.listItem) return false
  if ((item.style ?? 'normal') !== 'normal') return false
  return (item.children ?? []).every((child) => child._type === 'span' && !child.text)
}

/** The empty paragraphs in the document's body, in body order. Empty when there are none. */
export function emptyParagraphs(document: MigratedDocument): EmptyParagraph[] {
  const out: EmptyParagraph[] = []
  for (const [index, item] of (document.body ?? []).entries()) {
    if (isEmptyParagraph(item)) out.push({key: item._key, index})
  }
  return out
}
