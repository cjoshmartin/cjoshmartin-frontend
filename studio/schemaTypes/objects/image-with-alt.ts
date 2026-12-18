import {defineField, defineType} from 'sanity'

import {altField} from '../shared/alt-field'
import {ImagePrivacyInput} from '../../components/ImagePrivacyInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {isLinkPreviewImageField} from '../shared/link-preview-image'
import {studioIcon} from '../../components/StudioIcon'

/**
 * Image with alt text and caption, used for hero media, preview images and link preview images. Only
 * formats the image-privacy Function can strip are accepted, no EXIF or location is extracted, and
 * the input shows the Function's progress (../shared/image-privacy.ts). The caption is hidden on
 * images that only go into link previews (SEO images, Site settings), which show no caption.
 */
export const imageWithAlt = defineType({
  name: 'imageWithAlt',
  title: 'Image',
  type: 'image',
  icon: studioIcon('photo'),
  options: PRIVATE_IMAGE_OPTIONS,
  components: {input: ImagePrivacyInput},
  fields: [
    altField(),
    defineField({
      name: 'caption',
      type: 'string',
      hidden: ({path, document}) => isLinkPreviewImageField(path, document?._type),
    }),
  ],
  validation: (rule) => privateImageValidation(rule),
})
