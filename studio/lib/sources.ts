/*
 * The body's Sources block and its citations (SOURCES, docs/sources-spec.md), read the same way by
 * the Cite form, the [n] in the editor and validation. A body has one Sources block; a Cite points
 * at one of its sources by `_key` and is numbered by the source's place in the list.
 */

/** One source in a Sources block (schemaTypes/objects/sources.ts). */
export interface SourceValue {
  _key: string
  title?: string
  url?: string
  publisher?: string
  note?: string
}

interface SourcesBlockValue {
  _type: 'sources'
  sources?: SourceValue[]
}

function isSourcesBlock(item: unknown): item is SourcesBlockValue {
  return typeof item === 'object' && item !== null && (item as {_type?: unknown})._type === 'sources'
}

/** How many Sources blocks the body has (validation allows one). */
export function sourcesBlockCount(body: unknown): number {
  return Array.isArray(body) ? body.filter(isSourcesBlock).length : 0
}

/** The sources of the body's first Sources block, in order; empty when it has none. */
export function bodySources(body: unknown): SourceValue[] {
  if (!Array.isArray(body)) return []
  const block = body.find(isSourcesBlock)
  return (block?.sources ?? []).filter((item): item is SourceValue => typeof item?._key === 'string')
}

/** The [n] of the source with this key (1-based), or undefined when the list has no such source. */
export function sourceNumber(sources: SourceValue[], key: string | undefined): number | undefined {
  const index = key ? sources.findIndex((item) => item._key === key) : -1
  return index === -1 ? undefined : index + 1
}

/** How a source reads in the Cite form: "2. react-native-ble-plx". */
export function sourceLabel(item: SourceValue, n: number): string {
  return `${n}. ${item.title || item.url || 'Untitled source'}`
}

/** What's wrong with a Cite pointing at `key`, or undefined when it points at one of the body's sources. */
export function citeProblem(key: string | undefined, sources: SourceValue[]): string | undefined {
  if (sources.length === 0) return 'Add a Sources block to the body first, then pick a source here.'
  if (!key) return 'Pick the source this cites.'
  if (sourceNumber(sources, key) === undefined) return 'This source is no longer in the Sources block. Pick another one or remove the citation.'
  return undefined
}
