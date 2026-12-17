import type {SanityClient} from '@sanity/client'

/** The Sanity client. Tests pass a fake with only `fetch` and `listen`. */
export type LiveQueryClient = SanityClient

export interface LiveQueryOptions<T> {
  onResult: (result: T) => void
  onError: (error: unknown) => void
  /** Request tag, shown in Sanity's request logs. */
  tag: string
  /** Waits this long after the last change before fetching again. */
  delayMs?: number
}

/**
 * Runs a query, then runs it again whenever a document it matches changes. Drafts are included
 * (`raw` perspective). Returns a function that stops listening.
 */
export function liveQuery<T>(
  client: LiveQueryClient,
  query: string,
  params: Record<string, unknown>,
  {onResult, onError, tag, delayMs = 300}: LiveQueryOptions<T>,
): () => void {
  let stopped = false
  let latest = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const run = () => {
    const request = ++latest
    client.fetch<T>(query, params, {perspective: 'raw', tag}).then(
      (result) => {
        if (!stopped && request === latest) onResult(result)
      },
      (error: unknown) => {
        if (!stopped && request === latest) onError(error)
      },
    )
  }

  run()
  const subscription = client
    .listen(query, params, {
      events: ['mutation', 'reconnect'],
      includeResult: false,
      visibility: 'query',
      tag,
    })
    .subscribe({
      next: () => {
        if (stopped) return
        clearTimeout(timer)
        timer = setTimeout(run, delayMs)
      },
      error: (error: unknown) => {
        if (!stopped) onError(error)
      },
    })

  return () => {
    stopped = true
    clearTimeout(timer)
    subscription.unsubscribe()
  }
}
