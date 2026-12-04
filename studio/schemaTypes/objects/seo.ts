import {SearchIcon} from '@sanity/icons/Search'
import {defineField, defineType} from 'sanity'

import {SeoDescriptionInput, SeoTitleInput} from '../../components/SeoDefaultInput'

/**
 * Replaces Wagtail's `seo_title` and `search_description`. Both are optional overrides: while one
 * is empty, its input shows in grey the value the site uses instead (lib/seo-defaults.ts).
 */
export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  icon: SearchIcon,
  options: {collapsible: true, collapsed: false},
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description:
        'Overrides the page title in search results and link previews. When empty, the site uses the title shown in grey.',
      components: {input: SeoTitleInput},
      validation: (rule) =>
        rule.max(70).warning('Search engines usually cut titles longer than about 70 characters'),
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
          .max(160)
          .warning('Search engines usually cut descriptions longer than about 160 characters'),
    }),
  ],
})
