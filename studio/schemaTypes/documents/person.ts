import {defineField, defineType} from 'sanity'

import {altField} from '../shared/alt-field'
import {GROUPS, HIDDEN_ALL_FIELDS_GROUP, legacyField, NAME_FIELDSET} from '../shared/fields'
import {ImagePrivacyInput} from '../../components/ImagePrivacyInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {studioIcon} from '../../components/StudioIcon'

/** Author of posts and the person shown on the home page (Wagtail `home.Author`). */
export const person = defineType({
  name: 'person',
  title: 'Person',
  type: 'document',
  icon: studioIcon('users'),
  groups: [GROUPS.content, GROUPS.migration, HIDDEN_ALL_FIELDS_GROUP],
  fieldsets: [NAME_FIELDSET],
  fields: [
    defineField({
      name: 'firstName',
      type: 'string',
      group: GROUPS.content.name,
      fieldset: NAME_FIELDSET.name,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'lastName',
      type: 'string',
      group: GROUPS.content.name,
      fieldset: NAME_FIELDSET.name,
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
    defineField({name: 'location', type: 'string', group: GROUPS.content.name}),
    defineField({name: 'jobTitle', type: 'string', group: GROUPS.content.name}),
    defineField({name: 'bio', type: 'blockContent', group: GROUPS.content.name}),
    defineField({
      name: 'email',
      type: 'string',
      group: GROUPS.content.name,
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: 'github',
      title: 'GitHub',
      type: 'url',
      group: GROUPS.content.name,
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    legacyField(),
  ],
  preview: {
    select: {firstName: 'firstName', lastName: 'lastName', jobTitle: 'jobTitle', media: 'image'},
    prepare({firstName, lastName, jobTitle, media}) {
      return {
        title: [firstName, lastName].filter(Boolean).join(' ') || 'Unnamed person',
        subtitle: jobTitle,
        media,
      }
    },
  },
})
