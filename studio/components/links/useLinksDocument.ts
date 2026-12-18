import {useCallback, useEffect, useState} from 'react'

import {LINKS_DOCUMENT_ID, type LinksDocument} from '../../lib/links.ts'
import {liveQuery, type LiveQueryClient} from '../../lib/live-query.ts'

const LINKS_QUERY = `*[_id == $id][0]{_id, _type, _rev, groups}`

export type LinksState =
  | {status: 'loading'}
  | {status: 'error'; error: unknown}
  /** `document` is null when the dataset has no Links document yet. */
  | {status: 'ready'; document: LinksDocument | null}

/**
 * The dataset's Links document, kept up to date: an edit in another tab, or by someone else,
 * shows here within a second.
 */
export function useLinksDocument(client: LiveQueryClient): LinksState & {retry: () => void} {
  const [state, setState] = useState<LinksState>({status: 'loading'})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setState({status: 'loading'})
    return liveQuery<LinksDocument | null>(
      client,
      LINKS_QUERY,
      {id: LINKS_DOCUMENT_ID},
      {
        tag: 'studio.links',
        delayMs: 150,
        onResult: (document) =>
          setState({status: 'ready', document: document ? {...document, groups: document.groups ?? []} : null}),
        onError: (error) => setState({status: 'error', error}),
      },
    )
  }, [client, attempt])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  return {...state, retry}
}
