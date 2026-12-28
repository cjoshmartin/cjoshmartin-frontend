import { LinkMetadataError, type LinkMetadata } from '@/lib/linkMetadata'

/*
 * POST /api/link-metadata (SOURCES, docs/sources-spec.md): the title and publisher of a linked
 * page, for the Studio's Sources block and Link list (LINKLIST, docs/link-list-spec.md). The
 * Studio sends `{ url, documentId, dataset }` after the URL is saved in the draft.
 *
 * Only a URL already saved in a Sources block or Link list of that document (its draft, a release
 * version or the published one) is fetched. Only Sanity project members can save documents, so nobody else
 * can make the site fetch a page. The fetch itself only reaches public web pages
 * (lib/linkMetadata.ts).
 *
 * Answers: 200 `{ title?, publisher? }`; 404 `{ error: "not-in-document" }` while the URL isn't
 * saved yet (the Studio asks again); 422 `{ error: "unreadable" }` when the page can't be read;
 * 400 for a malformed request.
 */

/** Datasets the Studio edits (one workspace each). */
export const LINK_METADATA_DATASETS = ['production', 'staging'] as const
type Dataset = (typeof LINK_METADATA_DATASETS)[number]

/** Longest URL accepted. */
const MAX_URL_LENGTH = 2048

export interface LinkLookup {
  dataset: Dataset
  /** The published id: without "drafts." or "versions.<release>.". */
  documentId: string
  url: string
}

export interface LinkMetadataDeps {
  /** True when a Sources block or Link list in any version of the document holds the URL. */
  hasLink: (lookup: LinkLookup) => Promise<boolean>
  fetchMetadata: (url: string) => Promise<LinkMetadata>
  /** The Studio URL (NEXT_PUBLIC_SANITY_STUDIO_URL): its origin may call the route. */
  studioUrl: string
}

/** The published id of a draft or release version id, or null if it isn't a document id this accepts. */
export function publishedId(id: string): string | null {
  const base = id.replace(/^drafts\./, '').replace(/^versions\.[A-Za-z0-9_-]+\./, '')
  return /^[A-Za-z0-9_-]{1,128}$/.test(base) ? base : null
}

/** True for an origin the Studio runs on: local dev, *.sanity.studio, or the configured Studio URL. */
export function isStudioOrigin(origin: string, studioUrl: string): boolean {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) return true
  if (url.protocol === 'https:' && url.hostname.endsWith('.sanity.studio')) return true
  try {
    return url.origin === new URL(studioUrl).origin
  } catch {
    return false
  }
}

function corsHeaders(request: Request, studioUrl: string): Record<string, string> {
  const origin = request.headers.get('origin')
  const headers: Record<string, string> = { 'Cache-Control': 'no-store', Vary: 'Origin' }
  if (origin && isStudioOrigin(origin, studioUrl)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type'
  }
  return headers
}

/** The request's url, document and dataset, or null when one is missing or malformed. */
function parseRequest(body: unknown): LinkLookup | null {
  if (!body || typeof body !== 'object') return null
  const { url, documentId, dataset } = body as Record<string, unknown>
  if (typeof url !== 'string' || url.length === 0 || url.length > MAX_URL_LENGTH) return null
  if (typeof documentId !== 'string' || typeof dataset !== 'string') return null
  if (!(LINK_METADATA_DATASETS as readonly string[]).includes(dataset)) return null
  const id = publishedId(documentId)
  return id ? { url, documentId: id, dataset: dataset as Dataset } : null
}

export function createLinkMetadataHandlers(deps: LinkMetadataDeps) {
  async function POST(request: Request): Promise<Response> {
    const headers = corsHeaders(request, deps.studioUrl)
    const lookup = parseRequest(await request.json().catch(() => null))
    if (!lookup) return Response.json({ error: 'bad-request' }, { status: 400, headers })
    if (!(await deps.hasLink(lookup))) return Response.json({ error: 'not-in-document' }, { status: 404, headers })
    try {
      return Response.json(await deps.fetchMetadata(lookup.url), { headers })
    } catch (error) {
      if (!(error instanceof LinkMetadataError)) console.error('link-metadata:', error)
      return Response.json({ error: 'unreadable' }, { status: 422, headers })
    }
  }

  function OPTIONS(request: Request): Response {
    return new Response(null, { status: 204, headers: corsHeaders(request, deps.studioUrl) })
  }

  return { POST, OPTIONS }
}
