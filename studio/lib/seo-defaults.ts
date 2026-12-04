/**
 * What the site puts in a page's <title>, meta description, canonical URL and link-preview tags,
 * so the Studio can show it: in the empty SEO fields (as grey placeholders) and in the SEO preview.
 * It follows lib/seo.ts and `generateMetadata` in the Next.js app: app/page.tsx,
 * app/blog/[slug]/page.tsx, app/projects/[slug]/page.tsx and app/flex/[slug]/page.tsx.
 *
 * The Next.js app does not import from studio/, nor the Studio from it, so the site's text and
 * rules are repeated here from lib/seo-rules.ts. test/seo-defaults.test.ts checks that they match.
 */

/** `SITE_URL` in lib/seo-rules.ts. */
export const SITE_URL = 'https://cjoshmartin.com'

/** `SITE_NAME` in lib/seo-rules.ts. */
export const SITE_NAME = "Josh Martin's Website"

/** `SITE_DESCRIPTION` in lib/seo-rules.ts. */
export const SITE_DESCRIPTION =
  'This website showcase the work of Josh Martin. A Chicago based (freelance) programmer who can create your next mobile app, web application or embedded project'

/** `DEFAULT_IMAGE` in lib/seo-rules.ts: shared when a page has no image of its own. */
export const DEFAULT_IMAGE = {
  url: 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?fm=jpg&fit=crop&w=1200&h=630&q=80',
  width: 1200,
  height: 630,
  alt: 'Code on a laptop screen',
}

/** `LOCALE` in lib/seo-rules.ts. */
export const LOCALE = 'en_US'

/** Semrush Site Audit warns about titles longer than 70 characters, or of 10 characters or fewer. */
export const TITLE_MAX_LENGTH = 70
export const TITLE_MIN_LENGTH = 10
/** Search engines usually cut meta descriptions after about 160 characters. */
export const DESCRIPTION_MAX_LENGTH = 160
/** Size of the link-preview image the site serves (a crop around the hotspot). */
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

/** Document types with their own page, and so their own SEO fields. */
export type SeoDocumentType = 'homePage' | 'blogPost' | 'project' | 'flexPage'

export function isSeoDocumentType(value: unknown): value is SeoDocumentType {
  return value === 'homePage' || value === 'blogPost' || value === 'project' || value === 'flexPage'
}

/** `documentPath` in lib/seo-rules.ts. */
export function documentPath(type: SeoDocumentType, slug?: string | null): string {
  switch (type) {
    case 'homePage':
      return '/'
    case 'blogPost':
      return `/blog/${slug ?? ''}`
    case 'project':
      return `/projects/${slug ?? ''}`
    case 'flexPage':
      return `/flex/${slug ?? ''}`
  }
}

/** `absoluteUrl` in lib/seo-rules.ts. */
export function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`
}

/** `DOCUMENT_SECTIONS` in lib/seo-rules.ts: named in the <title> and article:section. */
export const DOCUMENT_SECTIONS: Record<SeoDocumentType, string | undefined> = {
  homePage: undefined,
  blogPost: 'Blog',
  project: 'Projects',
  flexPage: undefined,
}

/** `documentTitle` in lib/seo-rules.ts: the full <title>, from the page's own (or SEO) title. */
export function documentTitle(type: SeoDocumentType, title: string): string {
  return [title, DOCUMENT_SECTIONS[type], SITE_NAME].filter(Boolean).join(' - ')
}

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
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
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

/** An image field value: an asset reference with optional crop, hotspot and alt text. */
export interface ImageFieldValue {
  _type?: string
  asset?: {_ref?: string}
  crop?: unknown
  hotspot?: unknown
  alt?: string
}

/** The fields of the document the SEO preview reads. */
export interface SeoPreviewSource extends SeoDefaultsSource {
  slug?: unknown
  seo?: {title?: unknown; description?: unknown; image?: ImageFieldValue}
  isUnlisted?: unknown
  heroMedia?: unknown
  contentImage?: ImageFieldValue
  previewImage?: ImageFieldValue
  date?: unknown
}

function hasAsset(image: ImageFieldValue | undefined): image is ImageFieldValue & {
  asset: {_ref: string}
} {
  return typeof image?.asset?._ref === 'string' && image.asset._ref.length > 0
}

/**
 * The image the page shares in link previews, in the order the site picks it: the SEO image, then
 * the page's own image (the first hero image or the content image of a blog post; the content or
 * preview image of a project; the author's photo on the home page). Undefined: the default image.
 */
export function shareImageSource(
  document: SeoPreviewSource | undefined,
  authorImage?: ImageFieldValue,
): ImageFieldValue | undefined {
  const firstHero = Array.isArray(document?.heroMedia)
    ? (document.heroMedia[0] as ImageFieldValue | undefined)
    : undefined
  const heroImage = firstHero?._type === 'imageWithAlt' ? firstHero : undefined
  const candidates: (ImageFieldValue | undefined)[] = [document?.seo?.image]
  switch (document?._type) {
    case 'blogPost':
      candidates.push(heroImage, document.contentImage)
      break
    case 'project':
      candidates.push(document.contentImage, document.previewImage)
      break
    case 'homePage':
      candidates.push(authorImage)
      break
  }
  return candidates.find(hasAsset)
}

/** Width and height of an image asset, read from its id (`image-<sha1>-<width>x<height>-<format>`). */
export function assetDimensions(ref: string): {width: number; height: number} | undefined {
  const match = /^image-[^-]+-(\d+)x(\d+)-[a-z0-9]+$/i.exec(ref)
  return match ? {width: Number(match[1]), height: Number(match[2])} : undefined
}

export interface ShareImage {
  url: string
  width: number
  height: number
  alt?: string
  /** True when the page has no image of its own and shares the site's default. */
  isDefault: boolean
  /** Size of the uploaded original, when known. */
  original?: {width: number; height: number}
}

/** Everything a page shows search engines and link previews. */
export interface SeoPreview {
  type: SeoDocumentType
  url: string
  /** Full <title>. */
  title: string
  /** og:title and twitter:title. */
  shareTitle: string
  description: string
  /** True when the description is the site's default, shared with other pages. */
  descriptionIsDefault: boolean
  image: ShareImage
  ogType: 'website' | 'article'
  /** article:section and article:published_time (blog posts and projects). */
  section?: string
  publishedTime?: string
  noIndex: boolean
}

/**
 * What the site will output for this document, from its current (unsaved) values. `imageUrl` turns
 * the chosen image into its 1200x630 link-preview URL (the Studio builds it with @sanity/image-url,
 * as the site does).
 */
export function seoPreview(
  document: SeoPreviewSource & {_type: SeoDocumentType},
  options: {authorImage?: ImageFieldValue; imageUrl: (image: ImageFieldValue) => string},
): SeoPreview {
  const defaults = seoDefaults(document)
  const shareTitle = text(document.seo?.title) ?? defaults.title ?? ''
  const ownDescription = text(document.seo?.description)
  const description = ownDescription ?? defaults.description ?? SITE_DESCRIPTION
  const slug =
    typeof document.slug === 'object' && document.slug !== null
      ? text((document.slug as {current?: unknown}).current)
      : undefined
  const source = shareImageSource(document, options.authorImage)
  const image: ShareImage = source
    ? {
        url: options.imageUrl(source),
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: text(source.alt),
        isDefault: false,
        original: assetDimensions(source.asset!._ref!),
      }
    : {...DEFAULT_IMAGE, isDefault: true}
  return {
    type: document._type,
    url: absoluteUrl(documentPath(document._type, slug)),
    title: documentTitle(document._type, shareTitle),
    shareTitle,
    description,
    descriptionIsDefault: description === SITE_DESCRIPTION && document._type !== 'homePage',
    image,
    ogType: document._type === 'blogPost' || document._type === 'project' ? 'article' : 'website',
    section: DOCUMENT_SECTIONS[document._type],
    publishedTime: text(document.date),
    noIndex: document.isUnlisted === true,
  }
}

export interface SeoCheck {
  ok: boolean
  text: string
}

/** Best-practice checks of what the page will output (Semrush Site Audit and the Open Graph protocol). */
export function seoChecks(preview: SeoPreview): SeoCheck[] {
  const checks: SeoCheck[] = []
  const titleLength = preview.title.length
  checks.push(
    titleLength > TITLE_MAX_LENGTH
      ? {
          ok: false,
          text: `The page title is ${titleLength} characters. Search engines usually cut titles longer than ${TITLE_MAX_LENGTH}: shorten the SEO title.`,
        }
      : titleLength <= TITLE_MIN_LENGTH
        ? {
            ok: false,
            text: `The page title is only ${titleLength} characters. Use more than ${TITLE_MIN_LENGTH}.`,
          }
        : {
            ok: true,
            text: `The page title is ${titleLength} characters (at most ${TITLE_MAX_LENGTH}).`,
          },
  )
  const descriptionLength = preview.description.length
  checks.push(
    descriptionLength > DESCRIPTION_MAX_LENGTH
      ? {
          ok: false,
          text: `The description is ${descriptionLength} characters. Search engines usually cut it after about ${DESCRIPTION_MAX_LENGTH}.`,
        }
      : {
          ok: true,
          text: `The description is ${descriptionLength} characters (at most ${DESCRIPTION_MAX_LENGTH}).`,
        },
  )
  if (preview.descriptionIsDefault) {
    checks.push({
      ok: false,
      text: "The description is the site's default, which other pages share. Search engines flag duplicate descriptions: write one for this page.",
    })
  }
  if (preview.image.isDefault) {
    checks.push({
      ok: false,
      text: "No image of its own: link previews show the site's default image. Add an SEO image.",
    })
  } else {
    const original = preview.image.original
    if (original && (original.width < OG_IMAGE_WIDTH || original.height < OG_IMAGE_HEIGHT)) {
      checks.push({
        ok: false,
        text: `The image is ${original.width}x${original.height}. Link previews look best from ${OG_IMAGE_WIDTH}x${OG_IMAGE_HEIGHT} up.`,
      })
    }
    checks.push(
      preview.image.alt
        ? {ok: true, text: 'The image has alternative text (og:image:alt).'}
        : {
            ok: false,
            text: 'The image has no alternative text: the page title is used for og:image:alt. Add alt text to the image.',
          },
    )
  }
  if (preview.noIndex) {
    checks.push({
      ok: true,
      text: 'Unlisted: the page asks search engines not to index it (robots noindex).',
    })
  }
  return checks
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** The search and link-preview tags the page outputs, as HTML (the "Get code" of metatags.io). */
export function metaTagsHtml(preview: SeoPreview): string {
  const meta = (attribute: 'name' | 'property', key: string, content: string | number) =>
    `<meta ${attribute}="${key}" content="${escapeAttribute(String(content))}" />`
  const imageAlt = preview.image.alt ?? preview.shareTitle
  return [
    '<!-- Search -->',
    `<title>${escapeAttribute(preview.title)}</title>`,
    meta('name', 'description', preview.description),
    `<link rel="canonical" href="${escapeAttribute(preview.url)}" />`,
    ...(preview.noIndex ? [meta('name', 'robots', 'noindex, follow')] : []),
    '',
    '<!-- Open Graph (Facebook, LinkedIn, Slack, Discord, Pinterest) -->',
    meta('property', 'og:title', preview.shareTitle),
    meta('property', 'og:description', preview.description),
    meta('property', 'og:url', preview.url),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', LOCALE),
    meta('property', 'og:image', preview.image.url),
    meta('property', 'og:image:width', preview.image.width),
    meta('property', 'og:image:height', preview.image.height),
    meta('property', 'og:image:alt', imageAlt),
    meta('property', 'og:type', preview.ogType),
    ...(preview.ogType === 'article'
      ? [
          ...(preview.publishedTime
            ? [meta('property', 'article:published_time', preview.publishedTime)]
            : []),
          meta('property', 'article:author', SITE_URL),
          ...(preview.section ? [meta('property', 'article:section', preview.section)] : []),
        ]
      : []),
    '',
    '<!-- X -->',
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', preview.shareTitle),
    meta('name', 'twitter:description', preview.description),
    meta('name', 'twitter:image', preview.image.url),
    meta('name', 'twitter:image:alt', imageAlt),
  ].join('\n')
}
