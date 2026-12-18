import {defineField, defineType} from 'sanity'

import {AUDIENCE_OPTIONS} from '../constants'
import {altField} from '../shared/alt-field'
import {audienceField, GROUPS, HIDDEN_ALL_FIELDS_GROUP, legacyField} from '../shared/fields'
import {ImagePrivacyInput} from '../../components/ImagePrivacyInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {studioIcon} from '../../components/StudioIcon'

/** Service card on the home page (Wagtail `home.Service`). */
export const service = defineType({
  name: 'service',
  title: 'Service',
  type: 'document',
  icon: studioIcon('server'),
  groups: [GROUPS.content, GROUPS.migration, HIDDEN_ALL_FIELDS_GROUP],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      group: GROUPS.content.name,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      type: 'image',
      group: GROUPS.content.name,
      options: PRIVATE_IMAGE_OPTIONS,
      components: {input: ImagePrivacyInput},
      fields: [altField()],
      validation: (rule) => privateImageValidation(rule),
    }),
    defineField({name: 'description', type: 'blockContent', group: GROUPS.content.name}),
    defineField({
      name: 'link',
      type: 'url',
      group: GROUPS.content.name,
      description: 'Optional. When set, the whole card links here.',
      validation: (rule) => rule.uri({allowRelative: true, scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'linkText',
      title: 'Link text',
      type: 'string',
      group: GROUPS.content.name,
      description: 'Label for the link.',
      validation: (rule) =>
        rule
          .custom((value, context) => {
            const link = (context.parent as {link?: string} | undefined)?.link
            return link && !value?.trim() ? 'Add a label for the link' : true
          })
          .warning(),
    }),
    audienceField(GROUPS.content.name),
    legacyField(),
  ],
  preview: {
    select: {title: 'title', audience: 'audience', media: 'image'},
    prepare({title, audience, media}) {
      return {
        title: title || 'Untitled service',
        subtitle: AUDIENCE_OPTIONS.find((option) => option.value === audience)?.title,
        media,
      }
    },
  },
})
