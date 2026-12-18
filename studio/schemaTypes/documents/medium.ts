import {defineType} from 'sanity'

import {TAG_ORDERINGS, tagFields} from '../shared/tag-fields'
import {withNote} from '../../components/EditorNote'
import {tagNote} from '../../lib/editor-notes'
import {studioIcon} from '../../components/StudioIcon'

/** Project medium tag, for example Web, Mobile or 3D printing (Wagtail taggit `medium`). */
export const medium = defineType({
  name: 'medium',
  title: 'Medium',
  type: 'document',
  icon: studioIcon('tag'),
  fields: tagFields('medium'),
  orderings: TAG_ORDERINGS,
  components: {input: withNote((document) => tagNote('medium', document.title))},
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})
