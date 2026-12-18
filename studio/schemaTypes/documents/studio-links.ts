import {defineArrayMember, defineField, defineType} from 'sanity'

import {studioIcon} from '../../components/StudioIcon'
import {LINKS_TYPE} from '../../lib/links'

/**
 * The Links page's document (REP-280): every link for running the site, in groups. Each dataset
 * has one, `private.studioLinks`, which only logged-in people can read. You edit it on the Links
 * page, so it isn't in the sidebar, in search or in "+ Create". The page checks the same rules
 * before saving (lib/links.ts); these keep `sanity documents validate` in line with it.
 */
export const studioLinks = defineType({
  name: LINKS_TYPE,
  title: 'Links',
  type: 'document',
  icon: studioIcon('link'),
  __experimental_omnisearch_visibility: false,
  fields: [
    defineField({
      name: 'groups',
      type: 'array',
      description: 'Shown on the Links page in this order.',
      of: [
        defineArrayMember({
          name: 'linkGroup',
          title: 'Group',
          type: 'object',
          fields: [
            defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
            defineField({
              name: 'links',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'studioLink',
                  title: 'Link',
                  type: 'object',
                  fields: [
                    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
                    defineField({
                      name: 'url',
                      title: 'Address',
                      type: 'url',
                      validation: (rule) => rule.required().uri({scheme: ['https']}),
                    }),
                    defineField({
                      name: 'newTab',
                      title: 'Open in a new tab',
                      type: 'boolean',
                      initialValue: true,
                    }),
                  ],
                  preview: {select: {title: 'title', subtitle: 'url'}},
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'Links'})},
})
