import {defineField, defineType} from 'sanity'

import {DEFAULT_IMAGE_LAYOUT, IMAGE_LAYOUT_OPTIONS} from '../constants'
import {altField} from '../shared/alt-field'
import {ImageBlockEditorBlock} from '../../components/ImageBlockPreview'
import {ImagePrivacyInput} from '../../components/ImagePrivacyInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {studioIcon} from '../../components/StudioIcon'

/** Inline image inside rich text. `layout` carries Wagtail's embed format (fullwidth/left/right). */
export const imageBlock = defineType({
  name: 'imageBlock',
  title: 'Image',
  type: 'image',
  icon: studioIcon('photo'),
  options: PRIVATE_IMAGE_OPTIONS,
  // In the body editor the image shows placed and sized as on the site (ImageBlockEditorBlock).
  components: {input: ImagePrivacyInput, block: ImageBlockEditorBlock},
  fields: [
    altField(),
    defineField({name: 'caption', type: 'string', description: 'Shown under the image.'}),
    defineField({
      name: 'layout',
      type: 'string',
      description:
        'Left or right puts the image beside the paragraphs that follow it, and they wrap around it. Full width puts it on its own across the column.',
      options: {list: [...IMAGE_LAYOUT_OPTIONS], layout: 'radio', direction: 'horizontal'},
      initialValue: DEFAULT_IMAGE_LAYOUT,
      validation: (rule) => rule.required(),
    }),
  ],
  validation: (rule) => [
    rule.custom((value) => (value?.asset ? true : 'Choose an image or remove this block')),
    ...privateImageValidation(rule),
  ],
  preview: {
    select: {media: 'asset', alt: 'alt', caption: 'caption', layout: 'layout'},
    prepare({media, alt, caption, layout}) {
      const layoutTitle = IMAGE_LAYOUT_OPTIONS.find((option) => option.value === layout)?.title
      return {
        title: caption || alt || 'Image',
        subtitle: layoutTitle ? `Layout: ${layoutTitle}` : undefined,
        media,
      }
    },
  },
})
