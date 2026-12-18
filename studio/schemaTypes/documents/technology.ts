import {defineType} from 'sanity'

import {TAG_ORDERINGS, tagFields} from '../shared/tag-fields'
import {withNote} from '../../components/EditorNote'
import {tagNote} from '../../lib/editor-notes'
import {studioIcon} from '../../components/StudioIcon'

/** Project technology tag, for example Next.JS or Arduino (Wagtail taggit `technologies`). */
export const technology = defineType({
  name: 'technology',
  title: 'Technology',
  type: 'document',
  icon: studioIcon('code'),
  fields: tagFields('technology'),
  orderings: TAG_ORDERINGS,
  components: {input: withNote((document) => tagNote('technology', document.title))},
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})
