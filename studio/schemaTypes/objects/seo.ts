import {SearchIcon} from '@sanity/icons/Search'
import {defineField, defineType} from 'sanity'

import {SeoDescriptionInput, SeoTitleInput} from '../../components/SeoDefaultInput'
import {SeoInput} from '../../components/SeoPreview'
import {
  DESCRIPTION_MAX_LENGTH,
  documentTitle,
  isSeoDocumentType,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from '../../lib/seo-defaults'

/**
 * Replaces Wagtail's `seo_title` and `search_description`. All fields are optional overrides: while
 * one is empty, its input shows in grey the value the site uses instead (lib/seo-defaults.ts), and
 * the preview under the fields shows the page in search results and link previews.
 */
export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  icon: SearchIcon,
  options: {collapsible: true, collapsed: false},
  components: {input: SeoInput},
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description:
        'Overrides the page title in search results and link previews. When empty, the site uses the title shown in grey. The site adds the section and site name after it.',
      components: {input: SeoTitleInput},
      validation: (rule) =>
        rule
          .custom((title, context) => {
            const type = context.document?._type
            if (typeof title !== 'string' || !title.trim() || !isSeoDocumentType(type)) return true
            const full = documentTitle(type, title.trim())
            if (full.length > TITLE_MAX_LENGTH) {
              return `The full page title, "${full}", is ${full.length} characters. Search engines usually cut titles longer than ${TITLE_MAX_LENGTH}.`
            }
            if (full.length <= TITLE_MIN_LENGTH) {
              return `The full page title is only ${full.length} characters. Use more than ${TITLE_MIN_LENGTH}.`
            }
            return true
          })
          .warning(),
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 3,
      description:
        "Meta description for search results and link previews. When empty, the site uses the text shown in grey: the intro, or the site's default description.",
      components: {input: SeoDescriptionInput},
      validation: (rule) =>
        rule
          .max(DESCRIPTION_MAX_LENGTH)
          .warning(
            `Search engines usually cut descriptions longer than about ${DESCRIPTION_MAX_LENGTH} characters`,
          ),
    }),
    defineField({
      name: 'image',
      title: 'Social image',
      type: 'imageWithAlt',
      description:
        "Overrides the image in link previews (Open Graph and X cards), cropped to 1200x630 around the hotspot. When empty, the site uses the page's own image, or the site's default. Best from 1200x630 up.",
    }),
  ],
})
