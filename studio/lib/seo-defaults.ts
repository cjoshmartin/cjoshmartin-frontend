/**
 * What the site uses for a page's SEO title and description when its `seo` fields are empty, so
 * the Studio can show it in those fields. It follows `generateMetadata` in the Next.js app:
 * app/page.tsx, app/blog/[slug]/page.tsx, app/projects/[slug]/page.tsx and app/flex/[slug]/page.tsx.
 *
 * The Next.js app does not import from studio/, nor the Studio from it, so the site's own text is
 * repeated here from app/components/SEO/index.ts. test/seo-defaults.test.ts checks that it matches.
 */

/** `sitename` in app/components/SEO/index.ts. */
export const SITE_NAME = "Josh Martin's Website"

/** `defaultDescription` in app/components/SEO/index.ts. */
export const SITE_DESCRIPTION =
  'This website showcase the work of Josh Martin. A Chicago based (freelance) programmer who can create your next mobile app, web application or embedded project'

/** The fields of the document being edited that the defaults come from. */
export interface SeoDefaultsSource {
  _type?: unknown
  title?: unknown
  intro?: unknown
}

export interface SeoDefaults {
  title?: string
  description?: string
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

/** The SEO title and description the site uses for this document while its `seo` fields are empty. */
export function seoDefaults(document: SeoDefaultsSource | undefined): SeoDefaults {
  const title = text(document?.title)
  switch (document?._type) {
    case 'blogPost':
    case 'project':
      return {title, description: text(document.intro)}
    case 'homePage':
      return {title: title ?? SITE_NAME, description: SITE_DESCRIPTION}
    case 'flexPage':
      // The page has no description of its own: the root layout's site description applies.
      return {title, description: SITE_DESCRIPTION}
    default:
      return {}
  }
}
