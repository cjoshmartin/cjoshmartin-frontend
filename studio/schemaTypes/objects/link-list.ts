import {defineArrayMember, defineField, defineType} from 'sanity'

import {linkDetailsInput} from '../../components/LinkDetailsInput'
import {studioIcon} from '../../components/StudioIcon'

/*
 * Links inside a blog post or project body (LINKLIST, docs/link-list-spec.md): docs to follow,
 * "you can find the code here". The site shows them as the design system's LinkList
 * (/design-system#content): a mint "→", the title as the link and the short URL under it, so a
 * bare URL is never the link text. Not numbered: these aren't citations (that's Sources).
 */

/** One link in a Link list: its URL, and the title shown as the link. */
export const linkListItem = defineType({
  name: 'linkListItem',
  title: 'Link',
  type: 'object',
  icon: studioIcon('link'),
  // Pasting the URL fills an empty title from the page.
  components: {input: linkDetailsInput(['title'])},
  fields: [
    defineField({
      name: 'url',
      title: 'URL',
      type: 'url',
      description: 'Paste the link: the title fills in from the page when it is empty. The site shows a short form of it under the title.',
      validation: (rule) => rule.required().uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'title',
      type: 'string',
      description: 'The link text, e.g. "iOS Universal Links".',
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {title: 'title', url: 'url'},
    prepare: ({title, url}) => ({title: title || url || 'Untitled link', subtitle: title ? url : undefined}),
  },
})

/** A list of links, with an optional small label above ("Code"). */
export const linkList = defineType({
  name: 'linkList',
  title: 'Link list',
  type: 'object',
  icon: studioIcon('arrow-right'),
  fields: [
    defineField({name: 'label', type: 'string', description: 'Optional: a small gray label above the links, e.g. "Code".'}),
    defineField({
      name: 'links',
      type: 'array',
      of: [defineArrayMember({type: 'linkListItem'})],
      validation: (rule) => rule.required().min(1).error('Add at least one link, or remove the block.'),
    }),
  ],
  preview: {
    select: {label: 'label', links: 'links'},
    prepare: ({label, links}) => {
      const list = Array.isArray(links) ? (links as Array<{title?: string; url?: string}>) : []
      const count = `${list.length} ${list.length === 1 ? 'link' : 'links'}`
      return {
        title: label ? `Link list: ${label} (${count})` : `Link list: ${count}`,
        subtitle: list.map((item) => `→ ${item.title || item.url || 'Untitled'}`).join('  '),
      }
    },
  },
})
