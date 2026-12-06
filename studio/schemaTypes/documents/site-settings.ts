import {CogIcon} from '@sanity/icons/Cog'
import {ComposeIcon} from '@sanity/icons/Compose'
import {DocumentsIcon} from '@sanity/icons/Documents'
import {defineField, defineType, type Rule} from 'sanity'

import {
  assetDimensions,
  DESCRIPTION_MAX_LENGTH,
  FAVICON_LARGEST_SIZE,
  STATIC_PAGES,
  type StaticPage,
} from '../../lib/seo-defaults'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {seoWarnings} from '../shared/seo-validation'

const GROUPS = {
  site: {name: 'site', title: 'Site', icon: ComposeIcon, default: true},
  pages: {name: 'pages', title: 'Pages', icon: DocumentsIcon},
}

/** Titles of the Pages fields, which are the site's pages that are not Sanity documents. */
const PAGE_TITLES: Record<StaticPage, string> = {
  blogPage: 'Blog list (/blog)',
  projectsPage: 'Projects list (/projects)',
  clientProjectsPage: 'Client projects list (/projects?project_type=CLI)',
  personalProjectsPage: 'Personal projects list (/projects?project_type=PER)',
  startAProjectPage: 'Start a project (/start-a-project)',
  screenPage: 'Projects screen (/screen)',
  settingsPage: 'App settings (/settings)',
  asciiPage: 'ASCII art (/ascii)',
}

/** A page's SEO needs at least a title: the <title> is "<title> - <site name>". */
function requireTitle(rule: Rule) {
  return rule.custom((value: {title?: unknown} | undefined) =>
    typeof value?.title === 'string' && value.title.trim() ? true : 'Add a title for this page',
  )
}

/**
 * The site's own text for search engines and link previews: its name, description, default
 * image, favicon and section names, and the SEO of the pages that are not documents. The site reads it on
 * every page (sanity/lib/siteSettings.ts). A singleton with the fixed `_id` "siteSettings":
 * sanity.config.ts registers it in `document.singletons` and removes its create, duplicate, delete
 * and unpublish actions.
 */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  groups: [GROUPS.site, GROUPS.pages],
  fields: [
    defineField({
      name: 'siteName',
      title: 'Site name',
      type: 'string',
      group: GROUPS.site.name,
      description:
        'After every page title (for example "Interview Practice - Blog - <site name>"), as og:site_name in link previews, and as the WebSite name in structured data.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'siteDescription',
      title: 'Site description',
      type: 'text',
      rows: 3,
      group: GROUPS.site.name,
      description:
        'Meta description of the home page and of every page without its own (flex pages with an empty SEO description), and the WebSite description in structured data.',
      validation: (rule) => [
        rule.required(),
        rule
          .max(DESCRIPTION_MAX_LENGTH)
          .warning(
            `Search engines usually cut descriptions longer than about ${DESCRIPTION_MAX_LENGTH} characters`,
          ),
      ],
    }),
    defineField({
      name: 'defaultImage',
      title: 'Default social image',
      type: 'imageWithAlt',
      group: GROUPS.site.name,
      description:
        'Link-preview image (Open Graph and X cards) of pages without an image of their own, cropped to 1200x630 around the hotspot. Best from 1200x630 up, with alternative text.',
      validation: (rule) =>
        rule.custom((value: {asset?: unknown} | undefined) =>
          value?.asset ? true : 'Upload the default social image',
        ),
    }),
    defineField({
      name: 'favicon',
      title: 'Favicon',
      type: 'image',
      group: GROUPS.site.name,
      options: PRIVATE_IMAGE_OPTIONS,
      description: `The site's icon in browser tabs, bookmarks, phone home screens and Google search results (next to the site name). The site makes square PNGs from it: a picture that is not square is padded with transparent space, never cut off. Best square, at least ${FAVICON_LARGEST_SIZE}x${FAVICON_LARGEST_SIZE}, with a transparent background.`,
      validation: (rule) => [
        ...privateImageValidation(rule),
        rule
          .custom((value: {asset?: {_ref?: string}} | undefined) => {
            const ref = value?.asset?._ref
            if (!ref) {
              return 'Upload a favicon: without one, browsers and Google show a generic icon'
            }
            const size = assetDimensions(ref)
            return size && Math.max(size.width, size.height) < FAVICON_LARGEST_SIZE
              ? `The favicon is ${size.width}x${size.height}: the ${FAVICON_LARGEST_SIZE}x${FAVICON_LARGEST_SIZE} icon will look blurry. Upload one at least ${FAVICON_LARGEST_SIZE} pixels on its longer side.`
              : true
          })
          .warning(),
      ],
    }),
    defineField({
      name: 'blogSection',
      title: 'Blog section name',
      type: 'string',
      group: GROUPS.site.name,
      description:
        'In blog post page titles ("<post> - <this> - <site name>"), their article:section and their structured data.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'projectsSection',
      title: 'Projects section name',
      type: 'string',
      group: GROUPS.site.name,
      description:
        'In project page titles ("<project> - <this> - <site name>"), their article:section and their structured data.',
      validation: (rule) => rule.required(),
    }),
    ...(Object.keys(STATIC_PAGES) as StaticPage[]).map((name) =>
      defineField({
        name,
        title: PAGE_TITLES[name],
        type: 'seo',
        group: GROUPS.pages.name,
        description: STATIC_PAGES[name].noIndex
          ? 'A utility page, kept out of search results (noindex).'
          : undefined,
        // Replaces the seo type's validation, so its warnings are added back.
        validation: (rule) => [requireTitle(rule), rule.custom(seoWarnings).warning()],
      }),
    ),
  ],
  preview: {
    prepare: () => ({title: 'Site settings'}),
  },
})
