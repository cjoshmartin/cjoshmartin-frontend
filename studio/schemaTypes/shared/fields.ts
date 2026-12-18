import {ALL_FIELDS_GROUP, defineField, type FieldGroupDefinition, type FieldsetDefinition} from 'sanity'

import {AUDIENCE_OPTIONS, DEFAULT_AUDIENCE} from '../constants'
import {validateSlugFormat} from './validation'
import {withPageNote} from '../../components/EditorNote'
import {studioIcon} from '../../components/StudioIcon'

/** Field groups used across document types. `content` opens by default. */
export const GROUPS = {
  content: {name: 'content', title: 'Content', icon: studioIcon('file'), default: true},
  media: {name: 'media', title: 'Media', icon: studioIcon('photo')},
  details: {name: 'details', title: 'Details', icon: studioIcon('settings')},
  seo: {name: 'seo', title: 'SEO', icon: studioIcon('search')},
  migration: {name: 'migration', title: 'Migration', icon: studioIcon('database')},
} satisfies Record<string, FieldGroupDefinition>

/**
 * First and last name side by side (Person and Testimonial). The fieldset draws no box or title
 * of its own: the Studio stylesheet removes them, and stacks the two names on phones.
 */
export const NAME_FIELDSET = {
  name: 'name',
  title: 'Name',
  options: {columns: 2},
} satisfies FieldsetDefinition

/**
 * Sanity's "All fields" tab, hidden: the design's editors start at their first tab. Sanity still
 * shows it while Review changes is open, or when a link points at a field outside every tab.
 */
export const HIDDEN_ALL_FIELDS_GROUP = {...ALL_FIELDS_GROUP, hidden: true} satisfies FieldGroupDefinition

/**
 * `slug` generated from `title`. Uniqueness is Sanity's default slug check, which is scoped to the
 * document's own `_type` (a blog post and a project may share a slug, two blog posts may not).
 */
export function slugField(group?: string, page?: (slug: string) => string) {
  return defineField({
    name: 'slug',
    type: 'slug',
    group,
    options: {source: 'title', maxLength: 96},
    // With `page`, the address of the document's page shows under the slug ("Page: /flex/blog").
    ...(page ? {components: {input: withPageNote(page)}} : {}),
    validation: (rule) => rule.required().custom(validateSlugFormat),
  })
}

/** Search engine overrides. Falls back to the document's own title and intro on the frontend. */
export function seoField() {
  return defineField({
    name: 'seo',
    title: 'SEO',
    type: 'seo',
    group: GROUPS.seo.name,
  })
}

/**
 * Wagtail provenance, written once by the migration and never edited. `legacy.wagtailId` keys the
 * migrated pages' old Disqus threads in a Disqus export, so it must stay unchanged.
 */
export function legacyField() {
  return defineField({
    name: 'legacy',
    title: 'Wagtail origin (read-only)',
    type: 'legacy',
    group: GROUPS.migration.name,
    readOnly: true,
    hidden: ({value}) => value === undefined,
  })
}

export function audienceField(group?: string) {
  return defineField({
    name: 'audience',
    type: 'string',
    group,
    description: 'Which side of the site this belongs to.',
    options: {list: [...AUDIENCE_OPTIONS], layout: 'radio', direction: 'horizontal'},
    initialValue: DEFAULT_AUDIENCE,
    validation: (rule) => rule.required(),
  })
}
