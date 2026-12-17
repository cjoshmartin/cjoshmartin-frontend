/**
 * Which audience each blog post, project and service has, kept up to date while the Studio is open.
 *
 * Sanity opens a document from search (and from any other link) in the first list that claims it.
 * It asks each list synchronously, so the audience lists need the answer ready: this index holds it.
 * A document the index doesn't know yet is claimed by no list and opens on its own, which is better
 * than opening it in the wrong audience.
 */
import type {Audience} from '../schemaTypes/constants.ts'
import {AUDIENCE_TYPES, type ListDocument, mergeDrafts} from './content-lists.ts'
import {liveQuery, type LiveQueryClient} from './live-query.ts'

export const AUDIENCE_INDEX_QUERY = `*[_type in $types && !(_id in path("versions.**"))]{
  _id, _type, audience
}`

/** Published ID → audience. A draft's audience wins over its published copy's. */
export function buildAudienceMap(documents: ListDocument[]): Map<string, string | undefined> {
  return new Map(mergeDrafts(documents).map((row) => [row.id, row.value.audience]))
}

export interface AudienceIndex {
  /** The audience of a document, by published or draft ID; undefined while unknown. */
  audienceOf(id: string): string | undefined
  stop(): void
}

export function createAudienceIndex(client: LiveQueryClient): AudienceIndex {
  let audiences = new Map<string, string | undefined>()
  const stop = liveQuery<ListDocument[]>(
    client,
    AUDIENCE_INDEX_QUERY,
    {types: [...AUDIENCE_TYPES]},
    {
      tag: 'studio.audience-index',
      onResult: (documents) => {
        audiences = buildAudienceMap(documents)
      },
      // Keeps the last answer. With no answer, documents open on their own (see above).
      onError: (error) => console.warn('[audience index] could not update', error),
    },
  )
  return {
    audienceOf: (id) => audiences.get(id.replace(/^drafts\./, '')),
    stop,
  }
}

const indexes = new Map<string, AudienceIndex>()

/** One index per project and dataset, shared by every list of that workspace. */
export function audienceIndexFor(key: string, client: () => LiveQueryClient): AudienceIndex {
  let index = indexes.get(key)
  if (!index) {
    index = createAudienceIndex(client())
    indexes.set(key, index)
  }
  return index
}

/**
 * Whether an audience list claims an intent. It opens documents of its own type and audience, and
 * creates documents from its own template.
 */
export function audienceListClaims(
  list: {schemaType: string; audience: Audience; templateId: string},
  index: Pick<AudienceIndex, 'audienceOf'>,
  intent: string,
  params: {type?: string; id?: string; template?: string},
): boolean {
  if (params.type !== list.schemaType) return false
  if (intent === 'create') return params.template === list.templateId
  if (intent === 'edit') return !!params.id && index.audienceOf(params.id) === list.audience
  return false
}

/** Whether a list of a whole type claims an intent: any document of its type, or its template. */
export function typeListClaims(
  list: {schemaType: string; templateId: string},
  intent: string,
  params: {type?: string; template?: string},
): boolean {
  if (params.type !== list.schemaType) return false
  if (intent === 'create') return !params.template || params.template === list.templateId
  return intent === 'edit'
}
