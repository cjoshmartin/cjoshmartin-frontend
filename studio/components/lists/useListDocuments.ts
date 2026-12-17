import {useCallback, useEffect, useState} from 'react'

import {LIST_QUERY, type ListDocument} from '../../lib/content-lists.ts'
import {liveQuery, type LiveQueryClient} from '../../lib/live-query.ts'

export type ListState =
  | {status: 'loading'}
  | {status: 'error'; error: unknown}
  | {status: 'ready'; documents: ListDocument[]}

/** Every document of a type, drafts included, kept up to date while the list is open. */
export function useListDocuments(
  client: LiveQueryClient,
  schemaType: string,
): ListState & {retry: () => void} {
  const [state, setState] = useState<ListState>({status: 'loading'})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setState((current) => (current.status === 'ready' ? current : {status: 'loading'}))
    return liveQuery<ListDocument[]>(
      client,
      LIST_QUERY,
      {type: schemaType},
      {
        tag: 'studio.content-list',
        onResult: (documents) => setState({status: 'ready', documents}),
        onError: (error) => setState({status: 'error', error}),
      },
    )
  }, [client, schemaType, attempt])

  const retry = useCallback(() => {
    setState({status: 'loading'})
    setAttempt((count) => count + 1)
  }, [])

  return {...state, retry}
}
