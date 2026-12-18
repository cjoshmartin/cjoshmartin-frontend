/**
 * The document editors of the design (REP-240, phase 5): each type's tabs, the help texts, the
 * notes under the fields, the singletons' badge and the SEO image's "Now using" line.
 *
 * The help texts are the design's, except where the design dropped a fact the field needs (see
 * "Differences from the mockups" in docs/studio-redesign-plan.md).
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import type {
  DocumentActionComponent,
  DocumentActionsContext,
  DocumentBadgeComponent,
  DocumentBadgesContext,
  WorkspaceOptions,
} from 'sanity'

import {CARD_CAPTION} from '../components/TestimonialImageInput'
import {pageNote, REDIRECT_NOTE, tagNote} from '../lib/editor-notes'
import {type ImageFieldValue, NO_SHARE_IMAGE_LABEL, shareImageFallback} from '../lib/seo-defaults'
import {RemovedActionsBadge, singletonActions, singletonBadges} from '../lib/singleton-document'
import {schemaTypes} from '../schemaTypes'
import {legacy} from '../schemaTypes/objects/legacy'
import {altField} from '../schemaTypes/shared/alt-field'
import {NAME_FIELDSET} from '../schemaTypes/shared/fields'
import config from '../sanity.config'

interface FieldSettings {
  name: string
  title?: string
  description?: unknown
  fieldset?: string
  hidden?: unknown
  components?: {input?: unknown}
  fields?: FieldSettings[]
}

interface TypeSettings {
  name: string
  type: string
  groups?: {name: string; hidden?: boolean}[]
  fieldsets?: {name: string; options?: {columns?: number}}[]
  fields: FieldSettings[]
  components?: {input?: unknown}
}

const types = schemaTypes as unknown as TypeSettings[]

function type(name: string): TypeSettings {
  const found = types.find((candidate) => candidate.name === name)
  assert.ok(found, `no ${name} type`)
  return found
}

function field(typeName: string, name: string): FieldSettings {
  const found = type(typeName).fields.find((candidate) => candidate.name === name)
  assert.ok(found, `no ${typeName}.${name} field`)
  return found
}

/** The tabs an editor shows, in order ("All fields" is hidden). */
function tabs(typeName: string): string[] {
  return (type(typeName).groups ?? []).filter((group) => !group.hidden).map((group) => group.name)
}

const image = (ref: string): ImageFieldValue => ({_type: 'imageWithAlt', asset: {_ref: ref}})

describe('editor tabs', () => {
  it('match the design, without "All fields"', () => {
    const expected: Record<string, string[]> = {
      homePage: ['content', 'seo', 'migration'],
      siteSettings: ['site', 'pages'],
      blogPost: ['content', 'media', 'details', 'seo', 'migration'],
      project: ['content', 'media', 'details', 'seo', 'migration'],
      service: ['content', 'migration'],
      person: ['content', 'migration'],
      testimonial: ['content', 'migration'],
      flexPage: ['content', 'seo', 'migration'],
      medium: [],
      technology: [],
      redirect: [],
    }
    for (const [name, groups] of Object.entries(expected)) {
      assert.deepEqual(tabs(name), groups, name)
      if (groups.length === 0) continue
      // Sanity adds a visible "All fields" tab to every type with tabs, unless the type
      // declares that group itself, hidden.
      const all = (type(name).groups ?? []).find((group) => group.name === 'all-fields')
      assert.equal(all?.hidden, true, `${name} shows "All fields"`)
    }
  })
})

describe('editor help texts', () => {
  it('are the design texts', () => {
    const expected: [string, string, string | undefined][] = [
      ['homePage', 'bio', 'Intro text next to the profile photo.'],
      [
        'homePage',
        'author',
        'Whose photo, name, job title, location and links the home page shows.',
      ],
      [
        'homePage',
        'services',
        'Service cards, in this order. Each card shows only for its own audience.',
      ],
      [
        'siteSettings',
        'siteName',
        'After every page title (for example "Interview Practice - Blog - <site name>"), as og:site_name in link previews, and as the WebSite name in structured data.',
      ],
      [
        'siteSettings',
        'siteDescription',
        'Meta description of the home page and of every page without its own, and the WebSite description in structured data.',
      ],
      ['blogPost', 'date', 'Post date. Lists are sorted by it, newest first.'],
      [
        'blogPost',
        'intro',
        'One or two sentences shown on listing cards. Also the meta description when SEO description is empty.',
      ],
      [
        'blogPost',
        'heroMedia',
        'Shown at the top of the page. The first image is also the listing thumbnail and the default share image.',
      ],
      ['blogPost', 'audience', 'Which side of the site this belongs to.'],
      [
        'project',
        'heroMedia',
        'Shown at the top of the page. The first image is the last fallback for the listing thumbnail.',
      ],
      [
        'project',
        'previewImage',
        'Listing thumbnail, the page header when there is no hero image, and the default share image.',
      ],
      ['project', 'website', 'If the project has no body, its card links straight to this site.'],
      ['project', 'testimonials', 'Shown on the project page and on /screen. Order is kept.'],
      ['project', 'client', undefined],
      ['service', 'link', 'Optional. When set, the whole card links here.'],
      ['service', 'linkText', 'Label for the link.'],
      ['service', 'image', undefined],
      ['testimonial', 'image', 'Photo. The ASCII art is generated from it automatically.'],
      [
        'testimonial',
        'relationship',
        'How you know each other, for example "Managed Josh at Acme".',
      ],
      ['testimonial', 'link', 'Profile link, for example LinkedIn.'],
      ['person', 'image', undefined],
      [
        'redirect',
        'source',
        'Old path on this site, starting with "/", for example /blog/old-slug.',
      ],
      [
        'redirect',
        'destination',
        'Path on this site ("/blog/new-slug") or an absolute URL ("https://…").',
      ],
      [
        'redirect',
        'permanent',
        'On: permanent (308), search engines update their index. Off: temporary (307).',
      ],
    ]
    for (const [typeName, name, description] of expected) {
      assert.equal(field(typeName, name).description, description, `${typeName}.${name}`)
    }
  })

  it('keep the facts the design dropped', () => {
    // The image texts keep the hotspot and the best size; the favicon keeps the size and padding.
    assert.match(String(field('siteSettings', 'defaultImage').description), /around the hotspot/)
    assert.match(String(field('siteSettings', 'favicon').description), /at least 192x192/)
    assert.match(String(field('siteSettings', 'blogSection').description), /article:section/)
    // Project pages also show the unlisted banner.
    assert.match(String(field('project', 'isUnlisted').description), /"unlisted" banner/)
  })

  it('leave out Alternative text, and hide it under an empty image', () => {
    const alt = altField() as FieldSettings
    assert.equal(alt.description, undefined)
    const hidden = alt.hidden as (context: {parent?: unknown; value?: unknown}) => boolean
    assert.equal(hidden({parent: {}}), true)
    assert.equal(hidden({parent: undefined}), true)
    assert.equal(hidden({parent: {asset: {_ref: 'image-1'}}}), false)
    // Text left from a removed image stays visible, so it can be cleared.
    assert.equal(hidden({parent: {}, value: 'Old text'}), false)
  })
})

describe('Wagtail origin', () => {
  it('is titled "Wagtail origin (read-only)" on every document with it', () => {
    const withLegacy = types.filter(
      (candidate) =>
        candidate.type === 'document' &&
        candidate.fields.some((member) => member.name === 'legacy'),
    )
    assert.equal(withLegacy.length, 7)
    for (const candidate of withLegacy) {
      assert.equal(field(candidate.name, 'legacy').title, 'Wagtail origin (read-only)')
    }
  })

  it('shows only the values Wagtail had, without help texts except the Disqus note', () => {
    const fields = (legacy as unknown as {fields: FieldSettings[]}).fields
    for (const member of fields) {
      const hidden = member.hidden as (context: {value?: unknown}) => boolean
      assert.equal(hidden({value: undefined}), true, member.name)
      assert.equal(hidden({value: ''}), true, member.name)
      assert.equal(hidden({value: 0}), false, member.name)
      assert.equal(hidden({value: 'home.Author'}), false, member.name)
      if (member.name !== 'wagtailId') assert.equal(member.description, undefined, member.name)
    }
  })
})

describe('names side by side', () => {
  it('puts first and last name in a two-column fieldset on Person and Testimonial', () => {
    assert.deepEqual(NAME_FIELDSET.options, {columns: 2})
    for (const typeName of ['person', 'testimonial']) {
      assert.deepEqual(type(typeName).fieldsets, [NAME_FIELDSET], typeName)
      assert.equal(field(typeName, 'firstName').fieldset, 'name', typeName)
      assert.equal(field(typeName, 'lastName').fieldset, 'name', typeName)
      // Next to each other, before every other field.
      assert.deepEqual(
        type(typeName)
          .fields.slice(0, 2)
          .map((member) => member.name),
        ['firstName', 'lastName'],
      )
    }
  })
})

describe('editor notes', () => {
  it('shows a flex page address under its slug', () => {
    assert.equal(typeof field('flexPage', 'slug').components?.input, 'function')
    assert.equal(
      pageNote((slug) => `/flex/${slug}`, 'blog'),
      'Page: /flex/blog',
    )
    assert.equal(
      pageNote((slug) => `/flex/${slug}`, ''),
      undefined,
    )
    assert.equal(
      pageNote((slug) => `/flex/${slug}`, undefined),
      undefined,
    )
    // Other slugs have no address under them.
    assert.equal(field('blogPost', 'slug').components?.input, undefined)
  })

  it('shows the tag and redirect notes under their fields', () => {
    for (const name of ['medium', 'technology', 'redirect']) {
      assert.equal(typeof type(name).components?.input, 'function', name)
    }
    assert.equal(
      tagNote('medium', '3D Printing'),
      'Titles are unique per type, ignoring case. Projects filter by it: /projects?medium=3D Printing',
    )
    assert.equal(
      tagNote('technology', ' Arduino '),
      'Titles are unique per type, ignoring case. Projects filter by it: /projects?technologies=Arduino',
    )
    assert.match(tagNote('medium'), /\/projects\?medium=<title>$/)
    assert.equal(
      REDIRECT_NOTE,
      'Redirects are read when the site is built: a new or changed redirect needs a redeploy.',
    )
  })

  it('captions the testimonial card', () => {
    assert.equal(
      CARD_CAPTION,
      'The home page card, desktop layout scaled to the form. Updates as you type; hover the portrait to see the photo.',
    )
  })
})

describe('Home and Site settings', () => {
  const action = (name?: string) =>
    Object.assign((() => null) as unknown as DocumentActionComponent, {action: name})
  const actions = ['publish', 'delete', 'duplicate', 'unpublish', 'discardChanges', undefined].map(
    action,
  )

  it('have no Delete, Duplicate or Unpublish', () => {
    for (const name of ['homePage', 'siteSettings']) {
      assert.deepEqual(
        singletonActions(actions, name).map((candidate) => candidate.action),
        ['publish', 'discardChanges', undefined],
      )
    }
    assert.equal(singletonActions(actions, 'blogPost'), actions)
  })

  it('say so in a badge', () => {
    const other = (() => null) as unknown as DocumentBadgeComponent
    assert.deepEqual(singletonBadges([other], 'homePage'), [other, RemovedActionsBadge])
    assert.deepEqual(singletonBadges([other], 'siteSettings'), [other, RemovedActionsBadge])
    assert.deepEqual(singletonBadges([other], 'project'), [other])
    const badge = RemovedActionsBadge({} as Parameters<DocumentBadgeComponent>[0])
    assert.equal(badge?.label, 'Delete, Duplicate and Unpublish removed')
  })

  it('get the actions and the badge in both workspaces', () => {
    const workspaces = config as WorkspaceOptions[]
    assert.deepEqual(
      workspaces.map((workspace) => workspace.name),
      ['production', 'staging'],
    )
    const other = (() => null) as unknown as DocumentBadgeComponent
    for (const workspace of workspaces) {
      const {actions: resolveActions, badges} = workspace.document ?? {}
      assert.equal(typeof resolveActions, 'function', `${workspace.name} has no actions`)
      assert.equal(typeof badges, 'function', `${workspace.name} has no badges`)
      for (const schemaType of ['homePage', 'siteSettings']) {
        const kept = (
          resolveActions as (
            prev: DocumentActionComponent[],
            context: DocumentActionsContext,
          ) => DocumentActionComponent[]
        )(actions, {schemaType} as DocumentActionsContext)
        assert.deepEqual(
          kept.map((candidate) => candidate.action),
          ['publish', 'discardChanges', undefined],
          `${workspace.name} ${schemaType}`,
        )
        assert.deepEqual(
          (
            badges as (
              prev: DocumentBadgeComponent[],
              context: DocumentBadgesContext,
            ) => DocumentBadgeComponent[]
          )([other], {schemaType} as DocumentBadgesContext),
          [other, RemovedActionsBadge],
          `${workspace.name} ${schemaType}`,
        )
      }
    }
  })
})

describe('the SEO image\'s "Now using" line', () => {
  const hero = image('image-hero-1200x630-jpg')
  const preview = image('image-preview-1200x630-jpg')
  const author = image('image-author-800x800-jpg')
  const site = image('image-site-1200x630-jpg')
  const seo = image('image-seo-1200x630-jpg')

  it('names the field the page image is set in', () => {
    assert.deepEqual(
      shareImageFallback({_type: 'blogPost', heroMedia: [hero]}, {defaultImage: site}, undefined),
      {image: hero, label: 'Media › Hero media'},
    )
    assert.deepEqual(
      shareImageFallback(
        {_type: 'project', previewImage: preview},
        {defaultImage: site},
        undefined,
      ),
      {image: preview, label: 'Media › Preview image'},
    )
    assert.deepEqual(
      shareImageFallback({_type: 'homePage'}, {authorImage: author, defaultImage: site}, undefined),
      {image: author, label: "Content › Author's photo"},
    )
  })

  it("falls back to the site's default social image", () => {
    assert.deepEqual(shareImageFallback({_type: 'flexPage'}, {defaultImage: site}, undefined), {
      image: site,
      label: 'Site settings › Default social image',
    })
    assert.deepEqual(shareImageFallback({_type: 'project'}, {defaultImage: site}, undefined), {
      image: site,
      label: 'Site settings › Default social image',
    })
    // In Site settings, the default is on its Site tab.
    assert.deepEqual(
      shareImageFallback(
        {_type: 'siteSettings'},
        {defaultImage: site, staticPage: 'blogPage'},
        undefined,
      ),
      {image: site, label: 'Site › Default social image'},
    )
    assert.deepEqual(shareImageFallback({_type: 'flexPage'}, {}, undefined), {
      label: NO_SHARE_IMAGE_LABEL,
    })
  })

  it('is not shown while the SEO image is set', () => {
    assert.equal(
      shareImageFallback({_type: 'blogPost', heroMedia: [hero]}, {defaultImage: site}, seo),
      undefined,
    )
    // An image field without an upload is empty.
    assert.deepEqual(
      shareImageFallback({_type: 'flexPage'}, {defaultImage: site}, {_type: 'imageWithAlt'}),
      {image: site, label: 'Site settings › Default social image'},
    )
  })

  it('is on the SEO image field', () => {
    const seoType = types.find((candidate) => candidate.name === 'seo')
    const imageField = seoType?.fields.find((member) => member.name === 'image')
    assert.equal(typeof imageField?.components?.input, 'function')
  })
})
