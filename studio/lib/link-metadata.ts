import {SITE_URL} from './constants'

/*
 * Asks the site for a source link's title and publisher (SOURCES, docs/sources-spec.md;
 * app/api/link-metadata on the site). The site only reads a URL already saved in a Sources block
 * of the document, so this waits for the draft to save: while the site answers "not in document",
 * it asks again, up to `attempts` times.
 */

/** The site that answers: the one Presentation previews (SANITY_STUDIO_PREVIEW_URL), else the live site. */
export const LINK_METADATA_SITE_URL = process.env.SANITY_STUDIO_PREVIEW_URL || SITE_URL

export interface LinkMetadata {
  title?: string
  publisher?: string
}

export type LinkMetadataResult = {ok: true; metadata: LinkMetadata} | {ok: false}

export interface RequestLinkMetadataOptions {
  url: string
  documentId: string
  dataset: string
  siteUrl?: string
  signal?: AbortSignal
  fetch?: typeof fetch
  /** Times to ask while the URL isn't saved yet. */
  attempts?: number
  /** Wait between those, ms. */
  retryDelayMs?: number
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })

/** True for an http or https URL: the only links the site reads. */
export function isWebUrl(value: string | undefined): value is string {
  if (!value) return false
  try {
    const {protocol} = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

export async function requestLinkMetadata({
  url,
  documentId,
  dataset,
  siteUrl = LINK_METADATA_SITE_URL,
  signal,
  fetch: fetchImpl = fetch,
  attempts = 6,
  retryDelayMs = 1500,
}: RequestLinkMetadataOptions): Promise<LinkMetadataResult> {
  const endpoint = new URL('/api/link-metadata', siteUrl)
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url, documentId, dataset}),
      signal,
    })
    if (response.ok) {
      const body = (await response.json()) as LinkMetadata
      return {
        ok: true,
        metadata: {
          ...(typeof body.title === 'string' && body.title ? {title: body.title} : {}),
          ...(typeof body.publisher === 'string' && body.publisher ? {publisher: body.publisher} : {}),
        },
      }
    }
    // 404: the draft with this URL isn't saved yet.
    if (response.status !== 404 || attempt === attempts) return {ok: false}
    await wait(retryDelayMs, signal)
  }
  return {ok: false}
}
