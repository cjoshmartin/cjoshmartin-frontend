/**
 * New documents start with the right audience (REP-237): one template per type and audience, and
 * the create menu in the order REP-240 decided.
 */
import type {NewDocumentOptionsResolver, Template, TemplateResolver} from 'sanity'

import {AUDIENCE_NAMES, AUDIENCE_TYPES, audienceTemplateId} from '../lib/content-lists.ts'
import {LINKS_TYPE} from '../lib/links.ts'
import {AUDIENCE_OPTIONS} from '../schemaTypes/constants.ts'

const TYPE_TITLES = {blogPost: 'Blog post', project: 'Project', service: 'Service'} as const

/** Blog post, project and service, each for Developer and Maker. */
export const AUDIENCE_TEMPLATES: Template[] = AUDIENCE_TYPES.flatMap((schemaType) =>
  AUDIENCE_OPTIONS.map(({value: audience}) => ({
    id: audienceTemplateId(schemaType, audience),
    title: `${TYPE_TITLES[schemaType]} · ${AUDIENCE_NAMES[audience]}`,
    schemaType,
    value: {audience},
  })),
)

/**
 * Replaces Sanity's one template per audience type with the two audience templates, so every new
 * blog post, project or service is made for one audience on purpose. The Links document has no
 * template: each dataset has one, and the Links page makes it if it's missing.
 */
export const templates: TemplateResolver = (prev) => [
  ...prev.filter(
    (template) =>
      !(AUDIENCE_TYPES as readonly string[]).includes(template.id) && template.id !== LINKS_TYPE,
  ),
  ...AUDIENCE_TEMPLATES,
]

/** The create menu, in order. Home and Site settings are singletons, so they aren't offered. */
export const CREATE_MENU = [
  'blogPost-developer',
  'blogPost-maker',
  'project-developer',
  'project-maker',
  'service-developer',
  'service-maker',
  'flexPage',
  'person',
  'testimonial',
  'medium',
  'technology',
  'redirect',
]

/** Orders the global create menu. Other menus (a list's `+`) keep what Sanity offers. */
export const newDocumentOptions: NewDocumentOptionsResolver = (prev, {creationContext}) => {
  if (creationContext.type !== 'global') return prev
  return CREATE_MENU.flatMap((id) => prev.filter((item) => item.templateId === id))
}
