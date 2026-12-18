import {defineType} from 'sanity'

import {GROUPS, HIDDEN_ALL_FIELDS_GROUP, legacyField, seoField, slugField} from '../shared/fields'
import {
  authorField,
  bodyField,
  dateField,
  heroMediaField,
  introField,
  isUnlistedField,
  POST_ORDERINGS,
  postAudienceField,
  preparePostPreview,
  titleField,
} from '../shared/post-fields'
import {studioIcon} from '../../components/StudioIcon'

/** Blog post at /blog/<slug> (Wagtail `blog.BlogPage`). */
export const blogPost = defineType({
  name: 'blogPost',
  title: 'Blog post',
  type: 'document',
  icon: studioIcon('rss'),
  groups: [GROUPS.content, GROUPS.media, GROUPS.details, GROUPS.seo, GROUPS.migration, HIDDEN_ALL_FIELDS_GROUP],
  fields: [
    titleField(),
    slugField(GROUPS.content.name),
    dateField(),
    introField(),
    authorField(),
    bodyField(),
    heroMediaField('blogPost'),
    postAudienceField(),
    isUnlistedField(),
    seoField(),
    legacyField(),
  ],
  orderings: POST_ORDERINGS,
  preview: {
    select: {
      title: 'title',
      date: 'date',
      isUnlisted: 'isUnlisted',
      firstHeroMedia: 'heroMedia.0',
    },
    prepare: (selection) => preparePostPreview(selection),
  },
})
