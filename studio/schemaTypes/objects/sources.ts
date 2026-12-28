import {defineArrayMember, defineField, defineType} from 'sanity'

import {CiteEditorInline} from '../../components/CiteEditorInline'
import {CiteSourceInput} from '../../components/CiteSourceInput'
import {linkDetailsInput} from '../../components/LinkDetailsInput'
import {studioIcon} from '../../components/StudioIcon'
import {bodySources, citeProblem, sourcesBlockCount} from '../../lib/sources'

/*
 * Sources and citations in blog post and project bodies (SOURCES, docs/sources-spec.md). The
 * Sources block lists what the post relies on; the site shows it as the design system's Sources
 * list (/design-system#sources). A Cite in the text is a [n] that points at one of its sources by
 * key, numbered by the source's place in the list.
 */

/** One source: title and URL, plus who published it and what it backs up. */
export const source = defineType({
  name: 'source',
  title: 'Source',
  type: 'object',
  icon: studioIcon('link'),
  // Pasting the URL fills an empty title and publisher from the page.
  components: {input: linkDetailsInput(['title', 'publisher'])},
  fields: [
    defineField({
      name: 'url',
      title: 'URL',
      type: 'url',
      description: 'Paste the link: the title and publisher fill in from the page when they are empty.',
      validation: (rule) => rule.required().uri({scheme: ['http', 'https']}),
    }),
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'publisher', type: 'string', description: 'Who published it, e.g. "Bluetooth SIG".'}),
    defineField({name: 'note', type: 'string', description: 'Optional: what it backs up, e.g. "512-byte attribute limit".'}),
  ],
  preview: {
    select: {title: 'title', url: 'url', publisher: 'publisher'},
    prepare: ({title, url, publisher}) => ({title: title || url || 'Untitled source', subtitle: [publisher, url].filter(Boolean).join(' · ')}),
  },
})

/** The list of sources, shown numbered on the site wherever the block sits (usually at the end). */
export const sources = defineType({
  name: 'sources',
  title: 'Sources',
  type: 'object',
  icon: studioIcon('external-link'),
  fields: [
    defineField({
      name: 'sources',
      type: 'array',
      description: 'Numbered in this order. Cite one in the text with Cite in the toolbar.',
      of: [defineArrayMember({type: 'source'})],
      validation: (rule) => rule.required().min(1).error('Add at least one source, or remove the block.'),
    }),
  ],
  validation: (rule) =>
    rule.custom((_value, context) =>
      sourcesBlockCount((context.document as {body?: unknown} | undefined)?.body) > 1
        ? 'Only one Sources block per body: put every source in one block.'
        : true,
    ),
  preview: {
    select: {sources: 'sources'},
    prepare: ({sources: items}) => {
      const list = Array.isArray(items) ? (items as Array<{title?: string; url?: string}>) : []
      return {
        title: `Sources: ${list.length} ${list.length === 1 ? 'source' : 'sources'}`,
        subtitle: list.map((item, i) => `[${i + 1}] ${item.title || item.url || 'Untitled'}`).join('  '),
      }
    },
  },
})

/** A [n] citation in body text, pointing at a source of the body's Sources block. */
export const cite = defineType({
  name: 'cite',
  title: 'Cite',
  type: 'object',
  icon: studioIcon('quote'),
  components: {inlineBlock: CiteEditorInline},
  fields: [
    defineField({
      name: 'source',
      type: 'string',
      description: 'A source from the Sources block in this body.',
      components: {input: CiteSourceInput},
    }),
  ],
  // The custom rule also runs when the field is empty, so it doubles as the required check.
  validation: (rule) =>
    rule.custom((value: {source?: string} | undefined, context) =>
      citeProblem(value?.source, bodySources((context.document as {body?: unknown} | undefined)?.body)) ?? true,
    ),
  preview: {select: {source: 'source'}, prepare: () => ({title: 'Citation'})},
})
