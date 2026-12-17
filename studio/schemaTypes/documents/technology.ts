import {defineType} from 'sanity'

import {TAG_ORDERINGS, tagFields} from '../shared/tag-fields'
import {studioIcon} from '../../components/StudioIcon'

/** Project technology tag, for example Next.JS or Arduino (Wagtail taggit `technologies`). */
export const technology = defineType({
  name: 'technology',
  title: 'Technology',
  type: 'document',
  icon: studioIcon('code'),
  fields: tagFields('technology'),
  orderings: TAG_ORDERINGS,
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})
