import {defineField, defineType} from 'sanity'

import {SeoDescriptionInput, SeoTitleInput} from '../../components/SeoDefaultInput'
import {SeoImageInput} from '../../components/SeoImageInput'
import {SeoInput} from '../../components/SeoPreview'
import {seoWarnings} from '../shared/seo-validation'
import {studioIcon} from '../../components/StudioIcon'

/**
 * Replaces Wagtail's `seo_title` and `search_description`. All fields are optional overrides: while
 * one is empty, its input shows in grey the value the site uses instead (lib/seo-defaults.ts), and
 * the preview under the fields shows the page in search results and link previews. Site settings
 * uses it too, for the pages that are not documents (its Pages fields).
 *
 * The preview's best-practice checks are also warnings on these fields (`seoWarnings`), so they
 * show in the document's validation list. They check the values the page will use, defaults
 * included, and never stop publishing.
 */
export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  icon: studioIcon('search'),
  options: {collapsible: true, collapsed: false},
  components: {input: SeoInput},
  // A field of this type that sets its own validation replaces this: Site settings adds it back.
  validation: (rule) => rule.custom(seoWarnings).warning(),
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description:
        'Overrides the page title in search results and link previews. When empty, the site uses the title shown in grey. The site adds the section and site name after it.',
      components: {input: SeoTitleInput},
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 3,
      description:
        "Meta description for search results and link previews. When empty, the site uses the text shown in grey: the intro, or the site's default description.",
      components: {input: SeoDescriptionInput},
    }),
    defineField({
      name: 'image',
      title: 'Social image',
      type: 'imageWithAlt',
      description:
        'Overrides the image in link previews, cropped to 1200x630 around the hotspot. Best from 1200x630 up.',
      components: {input: SeoImageInput},
    }),
  ],
})
