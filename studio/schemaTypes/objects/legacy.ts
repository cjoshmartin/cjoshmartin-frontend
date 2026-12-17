import {defineField, defineType} from 'sanity'
import {studioIcon} from '../../components/StudioIcon'

/**
 * Where a document came from in Wagtail. Written by the migration and kept permanently for QA and
 * debugging, and because `wagtailId` keys the migrated pages' old Disqus threads in a Disqus export.
 */
export const legacy = defineType({
  name: 'legacy',
  title: 'Wagtail origin',
  type: 'object',
  icon: studioIcon('database'),
  readOnly: true,
  fields: [
    defineField({
      name: 'wagtailId',
      title: 'Wagtail ID',
      type: 'number',
      description: 'Wagtail page or snippet id. Was the Disqus thread identifier before the site moved to giscus.',
    }),
    defineField({
      name: 'wagtailType',
      title: 'Wagtail model',
      type: 'string',
      description: 'For example blog.BlogPage or home.Testimonial.',
    }),
    defineField({
      name: 'wagtailUrlPath',
      title: 'Wagtail URL path',
      type: 'string',
      description: 'Path of the page in the Wagtail page tree. Empty for snippets.',
    }),
    defineField({
      name: 'firstPublishedAt',
      title: 'First published in Wagtail',
      type: 'datetime',
    }),
    defineField({
      name: 'lastPublishedAt',
      title: 'Last published in Wagtail',
      type: 'datetime',
    }),
  ],
})
