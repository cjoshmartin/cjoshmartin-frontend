import {AddIcon} from '@sanity/icons/Add'
import type {StructureBuilder, StructureResolver} from 'sanity/structure'

import {ContentList} from '../components/lists/ContentList'
import {studioIcon} from '../components/StudioIcon'
import {
  type AudienceIndex,
  audienceIndexFor,
  audienceListClaims,
  typeListClaims,
} from '../lib/audience-index'
import {API_VERSION} from '../lib/constants'
import {
  type ContentListSpec,
  createLabel,
  DEVELOPER_LISTS,
  FLEX_PAGES_LIST,
  MAKER_LISTS,
  MEDIUMS_LIST,
  PEOPLE_LIST,
  REDIRECTS_LIST,
  TECHNOLOGIES_LIST,
  TESTIMONIALS_LIST,
} from '../lib/content-lists'
import {HOME_PAGE_ID, SITE_SETTINGS_ID} from '../schemaTypes/constants'
import {SIDEBAR_GROUPS} from './groups'

/**
 * Sanity's mark for "this child lists every document of the type", which lets a list item show a
 * live count. It is a well-known symbol, so the mark survives Sanity updates as long as the
 * feature does; if Sanity drops it, the count just doesn't show.
 */
const WHOLE_TYPE_CHILD = Symbol.for('sanity.structureBuilder.defaultDocumentTypeChild')

/** The pane of one document list, drawn by ContentList. */
export function contentListPane(S: StructureBuilder, spec: ContentListSpec, index: AudienceIndex) {
  const {audience} = spec
  return S.component(ContentList)
    .id(spec.id)
    .title(spec.paneTitle)
    .options({spec})
    .menuItems([
      S.menuItem()
        .title(createLabel(spec))
        .icon(AddIcon)
        .intent({type: 'create', params: {type: spec.schemaType, template: spec.templateId}})
        .showAsAction(true),
    ])
    .child((documentId) => S.document().documentId(documentId).schemaType(spec.schemaType))
    .canHandleIntent((intent, params) =>
      audience
        ? audienceListClaims({...spec, audience}, index, intent, params)
        : typeListClaims(spec, intent, params),
    )
}

function listItem(S: StructureBuilder, spec: ContentListSpec, index: AudienceIndex) {
  return S.listItem()
    .id(spec.id)
    .title(spec.title)
    .icon(studioIcon(spec.icon))
    .child(contentListPane(S, spec, index))
}

/** A list item with a live count of its documents, for lists that show a whole type. */
function countedListItem(S: StructureBuilder, spec: ContentListSpec, index: AudienceIndex) {
  const pane = contentListPane(S, spec, index)
  const child = Object.assign(() => pane, {[WHOLE_TYPE_CHILD]: spec.schemaType})
  return S.listItem()
    .id(spec.id)
    .title(spec.title)
    .icon(studioIcon(spec.icon))
    .schemaType(spec.schemaType)
    .child(child)
    .showCount()
}

export const structure: StructureResolver = (S, context) => {
  const index = audienceIndexFor(`${context.projectId}:${context.dataset}`, () =>
    context.getClient({apiVersion: API_VERSION}),
  )
  const [developer, maker, shared] = SIDEBAR_GROUPS.map((group) => group.title)

  return S.list()
    .title('Content')
    .items([
      S.divider().title(developer),
      ...DEVELOPER_LISTS.map((spec) => listItem(S, spec, index)),
      S.divider().title(maker),
      ...MAKER_LISTS.map((spec) => listItem(S, spec, index)),
      S.divider().title(shared),
      S.listItem().singleton(HOME_PAGE_ID).title('Home'),
      S.listItem().singleton(SITE_SETTINGS_ID).title('Site settings'),
      listItem(S, PEOPLE_LIST, index),
      listItem(S, TESTIMONIALS_LIST, index),
      S.listItem()
        .id('tags')
        .title('Tags')
        .icon(studioIcon('tag'))
        .child(
          S.list()
            .id('tags')
            .title('Tags')
            .items([
              countedListItem(S, MEDIUMS_LIST, index),
              countedListItem(S, TECHNOLOGIES_LIST, index),
            ]),
        ),
      listItem(S, REDIRECTS_LIST, index),
      listItem(S, FLEX_PAGES_LIST, index),
    ])
}
