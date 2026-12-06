import {type CustomValidatorResult, getPublishedId, type ValidationContext} from 'sanity'

import {API_VERSION} from '../../lib/constants'
import {
  type ImageFieldValue,
  isSeoDocumentType,
  isStaticPage,
  type OtherPage,
  otherPage,
  type SeoDocumentType,
  type SeoFieldsValue,
  seoChecks,
  type SeoPreviewSource,
  seoPreview,
  siteFavicon,
  type SiteSeo,
  type SiteSettingsValue,
  siteSeo,
  staticPagePreview,
} from '../../lib/seo-defaults'
import {SITE_SETTINGS_ID} from '../constants'

export const SEO_DOCUMENT_TYPES: SeoDocumentType[] = ['homePage', 'blogPost', 'project', 'flexPage']

/** A page with SEO fields, as `SEO_PAGES_QUERY` returns it. */
export type PublishedPage = SeoPreviewSource & {_id: string; _type: SeoDocumentType}

/** Every page with SEO fields (`$types`: SEO_DOCUMENT_TYPES), with what `otherPage` reads. */
export const SEO_PAGES_QUERY = `*[_type in $types]{_id, _type, title, intro, slug, isUnlisted, seo{title, description}}`

interface SeoContext {
  settings: SiteSettingsValue | null
  /** The photo of the person with this id: the home page shares its author's photo. */
  authorImage: ImageFieldValue | null
  pages: PublishedPage[]
}

/**
 * What the checks read besides the document, as the site reads it (published): Site settings,
 * the author's photo and every page with SEO fields.
 */
const SEO_CONTEXT_QUERY = `{
  "settings": *[_id == $settingsId][0]{siteName, siteDescription, defaultImage, favicon, blogSection, projectsSection},
  "authorImage": *[_id == $author][0].image,
  "pages": ${SEO_PAGES_QUERY}
}`

/** How long a fetched context is reused: validation runs again on every change while editing. */
const CACHE_MILLISECONDS = 15_000
const cache = new Map<string, {at: number; context: Promise<SeoContext>}>()

function fetchSeoContext(context: ValidationContext, author: string): Promise<SeoContext> {
  const client = context.getClient({apiVersion: API_VERSION})
  const {projectId, dataset} = client.config()
  const key = `${projectId}:${dataset}:${author}`
  const cached = cache.get(key)
  if (cached && Date.now() - cached.at < CACHE_MILLISECONDS) return cached.context
  const fetched = client
    .fetch<SeoContext>(
      SEO_CONTEXT_QUERY,
      {settingsId: SITE_SETTINGS_ID, author, types: SEO_DOCUMENT_TYPES},
      {perspective: 'published', tag: 'seo.validation'},
    )
    .catch((error: unknown) => {
      cache.delete(key)
      throw error
    })
  cache.set(key, {at: Date.now(), context: fetched})
  return fetched
}

/** The pages other than the one with this published id, as the duplicate checks compare them. */
export function otherPages(pages: PublishedPage[], ownId: string, site: SiteSeo): OtherPage[] {
  return pages.flatMap((page) => {
    const other = page._id === ownId ? undefined : otherPage(page, site)
    return other ? [other] : []
  })
}

/**
 * The SEO preview's best-practice checks (`seoChecks` in lib/seo-defaults.ts) as warnings, each on
 * the SEO field that fixes it: the title, the description or the social image, or the SEO object
 * for a site-wide matter. They never stop publishing. For a document, the other pages' titles
 * and descriptions are compared with its own; for a page in Site settings they are not.
 */
export async function seoWarnings(
  value: unknown,
  context: ValidationContext,
): Promise<CustomValidatorResult> {
  const document = context.document
  const type = document?._type
  const field = context.path?.[0]
  const staticPage = type === 'siteSettings' && isStaticPage(field) ? field : undefined
  if (!document || (!staticPage && !isSeoDocumentType(type))) return true

  const author = (document as {author?: {_ref?: string}}).author?._ref ?? ''
  const fetched = await fetchSeoContext(context, author)
  // The site name and section names come from Site settings: this document's own values inside
  // it, the published ones elsewhere (what the site reads).
  const settings = type === 'siteSettings' ? (document as SiteSettingsValue) : fetched.settings
  const site = siteSeo(settings)
  const options = {
    site,
    // The checks need only whether there is a favicon, not its URL.
    imageUrl: () => '',
    faviconUrl: siteFavicon(settings) ? 'favicon' : undefined,
  }

  let preview
  let others: OtherPage[] | undefined
  if (staticPage) {
    preview = staticPagePreview(staticPage, value as SeoFieldsValue | undefined, options)
  } else {
    const ownId = getPublishedId(document._id)
    preview = seoPreview(
      {...(document as SeoPreviewSource), _type: type as SeoDocumentType},
      {...options, authorImage: fetched.authorImage ?? undefined},
    )
    others = otherPages(fetched.pages, ownId, site)
  }

  const warnings = seoChecks(preview, others)
    .filter((check) => !check.ok)
    .map((check) => (check.field ? {message: check.text, path: [check.field]} : {message: check.text}))
  return warnings.length ? warnings : true
}
