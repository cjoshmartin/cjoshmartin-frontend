import {defineField, defineType} from 'sanity'

import {altField} from '../shared/alt-field'
import {GROUPS, HIDDEN_ALL_FIELDS_GROUP, legacyField, NAME_FIELDSET} from '../shared/fields'
import {TestimonialImageInput} from '../../components/TestimonialImageInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {studioIcon} from '../../components/StudioIcon'

/** Testimonial shown on the home page, on projects and on /screen (Wagtail `home.Testimonial`). */
export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  icon: studioIcon('quote'),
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
      description: 'Photo. The ASCII art is generated from it automatically.',
      options: PRIVATE_IMAGE_OPTIONS,
      // The image input with its privacy status, and the home page card under it.
      components: {input: TestimonialImageInput},
      fields: [altField()],
      validation: (rule) => [
        rule
          .custom((value) =>
            value?.asset ? true : 'Add a photo: the home page shows ASCII art generated from it',
          )
          .warning(),
        ...privateImageValidation(rule),
      ],
    }),
    defineField({name: 'jobTitle', type: 'string', group: GROUPS.content.name}),
    defineField({
      name: 'relationship',
      type: 'string',
      group: GROUPS.content.name,
      description: 'How you know each other, for example "Managed Josh at Acme".',
    }),
    defineField({
      name: 'link',
      type: 'url',
      group: GROUPS.content.name,
      description: 'Profile link, for example LinkedIn.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({name: 'body', type: 'blockContent', group: GROUPS.content.name}),
    // The Function's output: hidden from editors, who see the art in the card under the photo.
    // Both fields stay in the schema, because the Function reads and writes them.
    defineField({
      name: 'asciiArt',
      title: 'ASCII art',
      type: 'text',
      rows: 12,
      readOnly: true,
      hidden: true,
      description:
        'Generated from the photo by the testimonial-ascii-art Sanity Function: HTML of colored <span> characters and <br> line breaks. Do not edit; change the photo instead.',
    }),
    defineField({
      name: 'asciiArtSource',
      title: 'ASCII art source',
      type: 'string',
      readOnly: true,
      hidden: true,
      description:
        'Image asset _id the ASCII art was generated from. When it differs from the current photo, the art is regenerated.',
    }),
    legacyField(),
  ],
  preview: {
    select: {
      firstName: 'firstName',
      lastName: 'lastName',
      jobTitle: 'jobTitle',
      relationship: 'relationship',
      media: 'image',
    },
    prepare({firstName, lastName, jobTitle, relationship, media}) {
      return {
        title: [firstName, lastName].filter(Boolean).join(' ') || 'Unnamed testimonial',
        subtitle: jobTitle || relationship,
        media,
      }
    },
  },
})
