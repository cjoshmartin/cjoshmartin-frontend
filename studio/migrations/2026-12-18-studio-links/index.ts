/**
 * Creates the Links document (REP-280) with the first list of links, so the Links page isn't empty
 * after the merge. Safe to run twice: if the dataset already has a Links document, it's left alone,
 * edits and all. See lib/links.ts for the list.
 */
import {createIfNotExists, defineMigration} from 'sanity/migrate'

import {initialLinksDocument, LINKS_DOCUMENT_ID, LINKS_TYPE} from '../../lib/links.ts'

export default defineMigration({
  title: 'Create the Links document with the first list of links',
  documentTypes: [LINKS_TYPE],
  async *migrate(documents) {
    for await (const document of documents()) {
      if (document._id === LINKS_DOCUMENT_ID) return
    }
    // createIfNotExists, not create: a document made on the Links page meanwhile still wins.
    yield createIfNotExists(initialLinksDocument())
  },
})
