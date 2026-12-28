import { createClient } from 'next-sanity'

import { fetchLinkMetadata } from '@/lib/linkMetadata'
import { apiVersion, projectId, studioUrl } from '@/sanity/env'
import { token } from '@/sanity/lib/token'

import { createLinkMetadataHandlers } from './handler'

/** Whether any version of the document has the URL in a Sources block (see handler.ts). */
const SOURCE_SAVED_QUERY = /* groq */ `count(*[
  (_id == $id || _id == "drafts." + $id || _id in path("versions.*." + $id))
  && $url in body[_type == "sources"].sources[].url
]) > 0`

export const { POST, OPTIONS } = createLinkMetadataHandlers({
  studioUrl,
  fetchMetadata: (url) => fetchLinkMetadata(url),
  hasSource: ({ dataset, documentId, url }) =>
    createClient({ projectId, dataset, apiVersion, token, useCdn: false, perspective: 'raw' }).fetch<boolean>(
      SOURCE_SAVED_QUERY,
      { id: documentId, url },
      { cache: 'no-store' },
    ),
})
