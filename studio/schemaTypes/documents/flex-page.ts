import {defineField, defineType} from 'sanity'

import {GROUPS, HIDDEN_ALL_FIELDS_GROUP, legacyField, seoField, slugField} from '../shared/fields'
import {studioIcon} from '../../components/StudioIcon'
import {documentPath} from '../../lib/seo-defaults'

/** Free-form page at /flex/<slug> (Wagtail `flex.FlexPage`). Not listed in the sitemap. */
export const flexPage = defineType({
  name: 'flexPage',
  title: 'Flex page',
  type: 'document',
  icon: studioIcon('file'),
  groups: [GROUPS.content, GROUPS.seo, GROUPS.migration, HIDDEN_ALL_FIELDS_GROUP],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: GROUPS.content.name,
      validation: (rule) => rule.required(),
    }),
    slugField(GROUPS.content.name, (slug) => documentPath('flexPage', slug)),
    defineField({name: 'body', type: 'blockContent', group: GROUPS.content.name}),
    seoField(),
    legacyField(),
  ],
  preview: {
    select: {title: 'title', slug: 'slug.current'},
    prepare({title, slug}) {
      return {title: title || 'Untitled', subtitle: slug ? `/flex/${slug}` : 'No slug yet'}
    },
  },
})
