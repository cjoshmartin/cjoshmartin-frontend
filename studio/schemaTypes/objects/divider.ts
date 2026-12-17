import {defineField, defineType} from 'sanity'
import {studioIcon} from '../../components/StudioIcon'

/** Horizontal rule, from Wagtail `<hr>`. `style` exists because an object needs a field. */
export const divider = defineType({
  name: 'divider',
  type: 'object',
  icon: studioIcon('minus'),
  fields: [
    defineField({
      name: 'style',
      type: 'string',
      hidden: true,
      initialValue: 'line',
    }),
  ],
  preview: {
    prepare() {
      return {title: 'Divider', media: studioIcon('minus')}
    },
  },
})
