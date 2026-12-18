import {map, type Observable} from 'rxjs'
import {
  defineDocuments,
  defineLocations,
  type DocumentLocation,
  type DocumentLocationResolver,
  type DocumentLocationResolvers,
  type DocumentLocationsState,
  type PresentationPluginOptions,
} from 'sanity/presentation'

import {testimonialPath} from '../lib/testimonial-slug'
import {HOME_PAGE_ID} from '../schemaTypes/constants'

/** The route each document type lives at on the Next.js site. */
const HOME: DocumentLocation = {title: 'Home', href: '/'}
const BLOG_INDEX: DocumentLocation = {title: 'Blog', href: '/blog'}
const PROJECTS_INDEX: DocumentLocation = {title: 'Projects', href: '/projects'}
const SCREEN: DocumentLocation = {title: 'Projects screen (first testimonial)', href: '/screen'}

/** Opens the matching document when the preview navigates to one of these routes. */
export const mainDocuments = defineDocuments([
  {
    route: '/',
    filter: `_type == "homePage" && _id == "${HOME_PAGE_ID}"`,
  },
  {
    route: '/blog/:slug',
    filter: `_type == "blogPost" && slug.current == $slug`,
  },
  {
    route: '/projects/:slug',
    filter: `_type == "project" && slug.current == $slug`,
  },
  {
    route: '/flex/:slug',
    filter: `_type == "flexPage" && slug.current == $slug`,
  },
  {
    route: '/testimonials/:slug',
    filter: `_type == "testimonial" && slug.current == $slug`,
  },
])

/** Shows editors where a document appears on the site ("Used on" links), from its own fields. */
export const locationResolvers: DocumentLocationResolvers = {
  homePage: defineLocations({locations: [HOME]}),
  blogPost: defineLocations({
    select: {title: 'title', slug: 'slug.current'},
    resolve: (doc) => ({
      locations: [
        ...(doc?.slug ? [{title: doc.title || 'Untitled', href: `/blog/${doc.slug}`}] : []),
        BLOG_INDEX,
      ],
    }),
  }),
  project: defineLocations({
    select: {title: 'title', slug: 'slug.current'},
    resolve: (doc) => ({
      locations: [
        ...(doc?.slug ? [{title: doc.title || 'Untitled', href: `/projects/${doc.slug}`}] : []),
        PROJECTS_INDEX,
      ],
    }),
  }),
  flexPage: defineLocations({
    select: {title: 'title', slug: 'slug.current'},
    resolve: (doc) =>
      doc?.slug
        ? {locations: [{title: doc.title || 'Untitled', href: `/flex/${doc.slug}`}]}
        : {message: 'Add a slug to preview this page', tone: 'caution'},
  }),
}

/**
 * A testimonial and the projects that use it. A testimonial's "Used on" list needs the projects
 * that refer to it, which a resolver's `select` can't reach, so it has its own query.
 */
export const TESTIMONIAL_LOCATIONS_QUERY = /* groq */ `{
  "slug": *[_id == $id][0].slug.current,
  "projects": *[_type == "project" && references($id)] | order(date desc){
    title,
    "slug": slug.current,
    "listed": isUnlisted != true,
    "first": testimonials[0]._ref == $id
  }
}`

export interface TestimonialUsage {
  slug?: string | null
  projects?: Array<{
    title?: string | null
    slug?: string | null
    /** Not unlisted: /screen shows listed projects only. */
    listed?: boolean | null
    /** The project's first testimonial: /screen shows that one. */
    first?: boolean | null
  }> | null
}

/**
 * Where a testimonial appears: its own page, Home (every published testimonial is on the home page,
 * TESTIMONIALS_QUERY, newest first), each project page that uses it (any audience: this is only the
 * preview), and /screen when it is a listed project's first testimonial.
 */
export function testimonialLocations(
  usage: TestimonialUsage | null | undefined,
): DocumentLocationsState {
  const projects = (usage?.projects ?? []).filter((project) => project.slug)
  const onScreen = projects.some((project) => project.first && project.listed)
  return {
    locations: [
      ...(usage?.slug ? [{title: 'Testimonial page', href: testimonialPath(usage.slug)}] : []),
      HOME,
      ...projects.map((project) => ({
        title: project.title || 'Untitled',
        href: `/projects/${project.slug}`,
      })),
      ...(onScreen ? [SCREEN] : []),
    ],
  }
}

/** A GROQ projection of a resolver's `select`: `{title: 'title'}` gives `{"title": title}`. */
export function selectProjection(select: Record<string, string>): string {
  return `{${Object.entries(select)
    .map(([key, path]) => `"${key}": ${path}`)
    .join(', ')}}`
}

/**
 * Every type's "Used on" links: the testimonial's from TESTIMONIAL_LOCATIONS_QUERY, the others from
 * `locationResolvers`. Both follow the document as it is edited, in the perspective Presentation
 * shows.
 */
export const locations: DocumentLocationResolver = (params, context) => {
  const options = {perspective: params.perspectiveStack, variant: params.variant}
  if (params.type === 'testimonial') {
    const usage = context.documentStore.listenQuery(
      TESTIMONIAL_LOCATIONS_QUERY,
      {id: params.id},
      options,
    ) as Observable<TestimonialUsage | null>
    return usage.pipe(map(testimonialLocations))
  }

  const resolver = locationResolvers[params.type]
  if (!resolver || !('select' in resolver)) return resolver
  const document = context.documentStore.listenQuery(
    `*[_id == $id][0]${selectProjection(resolver.select)}`,
    {id: params.id},
    options,
  ) as Observable<Record<string, unknown> | null>
  return document.pipe(map((doc) => resolver.resolve(doc) ?? null))
}

export const resolve: PresentationPluginOptions['resolve'] = {mainDocuments, locations}
