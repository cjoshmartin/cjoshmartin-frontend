import {defineField, defineType} from 'sanity'
import {studioIcon} from '../../components/StudioIcon'

/**
 * Where a document came from in Wagtail. Written by the migration and kept permanently for QA and
 * debugging, and because `wagtailId` keys the migrated pages' old Disqus threads in a Disqus export.
 */
/** Hides a read-only field the migration left empty. */
function isEmpty({value}: {value?: unknown}): boolean {
  return value === undefined || value === null || value === ''
}

export const legacy = defineType({
  name: 'legacy',
  title: 'Wagtail origin',
  type: 'object',
  icon: studioIcon('database'),
  readOnly: true,
  // Only the values Wagtail had: a snippet (a person, a service) has no URL path or publish dates.
  fields: [
    defineField({
      name: 'wagtailId',
      title: 'Wagtail ID',
      type: 'number',
      hidden: isEmpty,
      description: 'Wagtail page or snippet id. Was the Disqus thread identifier before the site moved to giscus.',
    }),
    defineField({
      name: 'wagtailType',
      title: 'Wagtail model',
      type: 'string',
      hidden: isEmpty,
    }),
    defineField({
      name: 'wagtailUrlPath',
      title: 'Wagtail URL path',
      type: 'string',
      hidden: isEmpty,
    }),
    defineField({
      name: 'firstPublishedAt',
      title: 'First published in Wagtail',
      type: 'datetime',
      hidden: isEmpty,
    }),
    defineField({
      name: 'lastPublishedAt',
      title: 'Last published in Wagtail',
      type: 'datetime',
      hidden: isEmpty,
    }),
  ],
})
