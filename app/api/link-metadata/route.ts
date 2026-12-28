import { createClient } from 'next-sanity'

import { fetchLinkMetadata } from '@/lib/linkMetadata'
import { apiVersion, projectId, studioUrl } from '@/sanity/env'
import { token } from '@/sanity/lib/token'

import { createLinkMetadataHandlers } from './handler'

/** Whether any version of the document has the URL in a Sources block or Link list (see handler.ts). */
const LINK_SAVED_QUERY = /* groq */ `count(*[
  (_id == $id || _id == "drafts." + $id || _id in path("versions.*." + $id))
  && ($url in body[_type == "sources"].sources[].url || $url in body[_type == "linkList"].links[].url)
]) > 0`

export const { POST, OPTIONS } = createLinkMetadataHandlers({
  studioUrl,
  fetchMetadata: (url) => fetchLinkMetadata(url),
  hasLink: ({ dataset, documentId, url }) =>
    createClient({ projectId, dataset, apiVersion, token, useCdn: false, perspective: 'raw' }).fetch<boolean>(
      LINK_SAVED_QUERY,
      { id: documentId, url },
      { cache: 'no-store' },
    ),
})
