/**
 * What the site puts in a page's <title>, meta description, canonical URL and link-preview tags,
 * so the Studio can show it: in the empty SEO fields (as grey placeholders) and in the SEO preview.
 * It follows lib/seo.ts, sanity/lib/siteSettings.ts and `generateMetadata` in the Next.js app.
 *
 * The site's own text (its name, description, default image, section names and the SEO of the
 * pages that are not documents) is edited in the Site settings document, which the site and this
 * preview both read. The rules that turn it into titles and URLs are code: the Next.js app does
 * not import from studio/, nor the Studio from it, so they are repeated here from
 * lib/seo-rules.ts, and test/seo-defaults.test.ts checks that they give the same results.
 */

import {looksLikeFileName} from '../schemaTypes/shared/validation'

/** `SITE_URL` in lib/seo-rules.ts. */
export const SITE_URL = 'https://cjoshmartin.com'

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
/**
 * The smallest share of an image that a 1200x630 link preview may show before the checks warn:
 * a square image keeps 53%, a 4:3 one 70%, a portrait 3:4 one 39%.
 */
export const MIN_PREVIEW_IMAGE_SHARE = 0.6

/** An image field value: an asset reference with optional crop, hotspot and alt text. */
export interface ImageFieldValue {
  _type?: string
  asset?: {_ref?: string}
  crop?: unknown
  hotspot?: unknown
  alt?: string
}

/** The Site settings fields the SEO rules use, as stored. */
export interface SiteSettingsValue {
  siteName?: unknown
  siteDescription?: unknown
  defaultImage?: ImageFieldValue
  favicon?: ImageFieldValue
  blogSection?: unknown
  projectsSection?: unknown
}

/** `SiteSeo` in lib/seo-rules.ts, with the default image as the stored image field. */
export interface SiteSeo {
  name: string
  description: string
  defaultImage?: ImageFieldValue
  sections: {blogPost: string; project: string}
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function hasAsset(image: ImageFieldValue | undefined): image is ImageFieldValue & {
  asset: {_ref: string}
} {
  return typeof image?.asset?._ref === 'string' && image.asset._ref.length > 0
}

/** The largest of the site's favicon PNGs (`FAVICON_SIZES` in lib/seo-rules.ts). */
export const FAVICON_LARGEST_SIZE = 192

/**
 * An image's crop in pixels (the whole image when nothing is cropped), as `cropRect` in
 * sanity/lib/imageDimensions.ts computes it: the site passes it as the `rect` of the favicon's
 * square PNGs, so the CDN pads the picture instead of cropping it to a square. Undefined when the
 * asset id is not an image id.
 */
export function cropRect(
  image: ImageFieldValue,
): {left: number; top: number; width: number; height: number} | undefined {
  const size = image.asset?._ref ? assetDimensions(image.asset._ref) : undefined
  if (!size) return undefined
  const crop = (image.crop ?? {}) as {left?: number; top?: number; right?: number; bottom?: number}
  const left = Math.round((crop.left ?? 0) * size.width)
  const top = Math.round((crop.top ?? 0) * size.height)
  return {
    left,
    top,
    width: Math.round(size.width - (crop.right ?? 0) * size.width - left),
    height: Math.round(size.height - (crop.bottom ?? 0) * size.height - top),
  }
}

/** The favicon in Site settings, when it has an image. */
export function siteFavicon(
  settings: SiteSettingsValue | null | undefined,
): ImageFieldValue | undefined {
  return hasAsset(settings?.favicon) ? settings.favicon : undefined
}

/** The site-wide values, as sanity/lib/siteSettings.ts reads them from the Site settings document. */
export function siteSeo(settings: SiteSettingsValue | null | undefined): SiteSeo {
  return {
    name: text(settings?.siteName) ?? '',
    description: text(settings?.siteDescription) ?? '',
    defaultImage: hasAsset(settings?.defaultImage) ? settings.defaultImage : undefined,
    sections: {
      blogPost: text(settings?.blogSection) ?? '',
      project: text(settings?.projectsSection) ?? '',
    },
  }
}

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

/**
 * `pageTitle` in lib/seo-rules.ts: the page's own title, its section (if any), then the site name,
 * which is not repeated after a title that is the site name itself.
 */
export function pageTitle(site: SiteSeo, title: string, section?: string): string {
  const parts = [title, section]
  if (title !== site.name) parts.push(site.name)
  return parts.filter(Boolean).join(' - ')
}

/** `documentSection` in lib/seo-rules.ts. */
export function documentSection(site: SiteSeo, type: SeoDocumentType): string | undefined {
  switch (type) {
    case 'blogPost':
      return site.sections.blogPost
    case 'project':
      return site.sections.project
    default:
      return undefined
  }
}

/** `documentTitle` in lib/seo-rules.ts: the full <title>, from the page's own (or SEO) title. */
export function documentTitle(site: SiteSeo, type: SeoDocumentType, title: string): string {
  return pageTitle(site, title, documentSection(site, type))
}

/** `STATIC_PAGES` in lib/seo-rules.ts: the Site settings fields holding the SEO of non-document pages. */
export const STATIC_PAGES = {
  blogPage: {path: '/blog', noIndex: false},
  projectsPage: {path: '/projects', noIndex: false},
  clientProjectsPage: {path: '/projects', noIndex: false},
  personalProjectsPage: {path: '/projects', noIndex: false},
  startAProjectPage: {path: '/start-a-project', noIndex: false},
  screenPage: {path: '/screen', noIndex: true},
  settingsPage: {path: '/settings', noIndex: true},
  asciiPage: {path: '/ascii', noIndex: true},
} as const

export type StaticPage = keyof typeof STATIC_PAGES

export function isStaticPage(value: unknown): value is StaticPage {
  return typeof value === 'string' && Object.hasOwn(STATIC_PAGES, value)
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

/**
 * The SEO title and description the site uses while a page's `seo` fields are empty: for a
 * document, from the document; for a page in Site settings (`staticPage`), the site description.
 */
export function seoDefaults(
  document: SeoDefaultsSource | undefined,
  site: SiteSeo,
  staticPage?: StaticPage,
): SeoDefaults {
  if (staticPage) return {description: text(site.description)}
  const title = text(document?.title)
  switch (document?._type) {
    case 'blogPost':
    case 'project':
      return {title, description: text(document.intro)}
    case 'homePage':
      // The site name, not the document's title ("Home"): `homePageTitle` in lib/seo-rules.ts.
      return {title: text(site.name), description: text(site.description)}
    case 'flexPage':
      // The page has no description of its own: the site description applies.
      return {title, description: text(site.description)}
    default:
      return {}
  }
}

/** The fields of the document the SEO preview reads. */
export interface SeoPreviewSource extends SeoDefaultsSource {
  slug?: unknown
  seo?: SeoFieldsValue
  isUnlisted?: unknown
  heroMedia?: unknown
  previewImage?: ImageFieldValue
  date?: unknown
}

/** An `seo` object as stored. */
export interface SeoFieldsValue {
  title?: unknown
  description?: unknown
  image?: ImageFieldValue
}

/**
 * The image the page shares in link previews, in the order the site picks it: the SEO image, then
 * the page's own image (the first hero image of a blog post; the preview image of a project; the
 * author's photo on the home page). Undefined: the site's default.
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
      candidates.push(heroImage)
      break
    case 'project':
      candidates.push(document.previewImage)
      break
    case 'homePage':
      candidates.push(authorImage)
      break
  }
  return candidates.find(hasAsset)
}

/** Where a page's link-preview image comes from while its SEO image is empty. */
export interface ShareImageFallback {
  /** The image, or undefined when there is none, not even the site default. */
  image?: ImageFieldValue
  /** The field it is set in, as the Studio shows it ("Media › Preview image"). */
  label: string
}

/** Shown when a page has no image of its own and Site settings has no default either. */
export const NO_SHARE_IMAGE_LABEL = 'no image: Site settings has no default social image'

/**
 * The image a page shares while its SEO image is empty (shareImageSource without the SEO image),
 * and where to change it, for the "Now using" line under Social image. Undefined while the SEO
 * image is set, since that is what the page uses. `defaultImage` is Site settings' default social
 * image; a page in Site settings (`staticPage`) names it as "Site › …", the tab it is on there.
 */
export function shareImageFallback(
  document: SeoPreviewSource | undefined,
  options: {authorImage?: ImageFieldValue; defaultImage?: ImageFieldValue; staticPage?: StaticPage},
  seoImage: ImageFieldValue | undefined,
): ShareImageFallback | undefined {
  if (hasAsset(seoImage)) return undefined
  const page = options.staticPage
    ? undefined
    : shareImageSource({...document, seo: undefined}, options.authorImage)
  if (page) {
    const label =
      document?._type === 'blogPost'
        ? 'Media › Hero media'
        : document?._type === 'project'
          ? 'Media › Preview image'
          : "Content › Author's photo"
    return {image: page, label}
  }
  if (hasAsset(options.defaultImage)) {
    return {
      image: options.defaultImage,
      label: options.staticPage ? 'Site › Default social image' : 'Site settings › Default social image',
    }
  }
  return {label: NO_SHARE_IMAGE_LABEL}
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
  /**
   * Where the image is set: the SEO image, the page's own image, the author's photo (the home
   * page's own image) or the default social image in Site settings.
   */
  origin: 'seo' | 'page' | 'author' | 'default'
  /** Size of the uploaded original, when known. */
  original?: {width: number; height: number}
  /** Size of the part the editor kept with the crop tool (the original when not cropped), when known. */
  cropped?: {width: number; height: number}
  /** True when the editor set a hotspot, around which the 1200x630 preview is cut. */
  hasHotspot: boolean
}

/** Everything a page shows search engines and link previews. */
export interface SeoPreview {
  siteName: string
  /** URL of the site's favicon, which Google shows next to the site name. Undefined when there is none. */
  favicon?: string
  url: string
  /** Full <title>. */
  title: string
  /** og:title and twitter:title. */
  shareTitle: string
  description: string
  /** True when the description is the site's default, shared with other pages. */
  descriptionIsDefault: boolean
  /** Undefined when the page has no image and Site settings has no default image. */
  image?: ShareImage
  ogType: 'website' | 'article'
  /** article:section and article:published_time (blog posts and projects). */
  section?: string
  publishedTime?: string
  noIndex: boolean
}

interface PreviewOptions {
  site: SiteSeo
  /** Turns an image into its 1200x630 link-preview URL (built with @sanity/image-url, as the site does). */
  imageUrl: (image: ImageFieldValue) => string
  /** URL of the favicon in Site settings, as the site builds it. */
  faviconUrl?: string
}

function shareImage(
  source: ImageFieldValue | undefined,
  {site, imageUrl}: PreviewOptions,
  sourceOrigin: Exclude<ShareImage['origin'], 'default'>,
): ShareImage | undefined {
  const image = source ?? site.defaultImage
  if (!hasAsset(image)) return undefined
  const rect = cropRect(image)
  return {
    url: imageUrl(image),
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt: text(image.alt),
    isDefault: !source,
    origin: source ? sourceOrigin : 'default',
    original: assetDimensions(image.asset._ref),
    cropped: rect && {width: rect.width, height: rect.height},
    hasHotspot: typeof image.hotspot === 'object' && image.hotspot !== null,
  }
}

/** What the site will output for this document, from its current (unsaved) values. */
export function seoPreview(
  document: SeoPreviewSource & {_type: SeoDocumentType},
  options: PreviewOptions & {authorImage?: ImageFieldValue},
): SeoPreview {
  const {site} = options
  const defaults = seoDefaults(document, site)
  const shareTitle = text(document.seo?.title) ?? defaults.title ?? ''
  const description = text(document.seo?.description) ?? defaults.description ?? site.description
  const slug =
    typeof document.slug === 'object' && document.slug !== null
      ? text((document.slug as {current?: unknown}).current)
      : undefined
  const isArticle = document._type === 'blogPost' || document._type === 'project'
  return {
    siteName: site.name,
    favicon: options.faviconUrl,
    url: absoluteUrl(documentPath(document._type, slug)),
    title: documentTitle(site, document._type, shareTitle),
    shareTitle,
    description,
    descriptionIsDefault: description === site.description && document._type !== 'homePage',
    image: shareImage(
      shareImageSource(document, options.authorImage),
      options,
      hasAsset(document.seo?.image) ? 'seo' : document._type === 'homePage' ? 'author' : 'page',
    ),
    ogType: isArticle ? 'article' : 'website',
    section: documentSection(site, document._type),
    publishedTime: isArticle ? text(document.date) : undefined,
    noIndex: document.isUnlisted === true,
  }
}

/** What the site will output for one of the pages whose SEO is in Site settings. */
export function staticPagePreview(
  page: StaticPage,
  seo: SeoFieldsValue | undefined,
  options: PreviewOptions,
): SeoPreview {
  const {site} = options
  const shareTitle = text(seo?.title) ?? ''
  const description = text(seo?.description) ?? site.description
  return {
    siteName: site.name,
    favicon: options.faviconUrl,
    url: absoluteUrl(STATIC_PAGES[page].path),
    title: pageTitle(site, shareTitle),
    shareTitle,
    description,
    descriptionIsDefault: description === site.description,
    image: shareImage(hasAsset(seo?.image) ? seo.image : undefined, options, 'seo'),
    ogType: 'website',
    noIndex: STATIC_PAGES[page].noIndex,
  }
}

/** The SEO field a check is about: the Studio puts its warning on that field. */
export type SeoField = 'title' | 'description' | 'image'

export interface SeoCheck {
  ok: boolean
  text: string
  /** The SEO field that fixes it. Undefined for a site-wide matter, fixed in Site settings. */
  field?: SeoField
}

/** Another published page, for the checks that each page has its own title and description. */
export interface OtherPage {
  id: string
  /** How a message names it, for example `blog post "Interview Practice"`. */
  label: string
  /** Its full <title>. */
  title: string
  /** Its meta description. Undefined when it is the site's default, which its own check reports. */
  description?: string
}

const TYPE_LABELS: Record<SeoDocumentType, string> = {
  homePage: 'the home page',
  blogPost: 'blog post',
  project: 'project',
  flexPage: 'flex page',
}

/** A published document as an `OtherPage`. Undefined when it is unlisted (noindex). */
export function otherPage(
  document: SeoPreviewSource & {_id: string; _type: SeoDocumentType},
  site: SiteSeo,
): OtherPage | undefined {
  const preview = seoPreview(document, {site, imageUrl: () => ''})
  if (preview.noIndex) return undefined
  return {
    id: document._id,
    label:
      document._type === 'homePage'
        ? TYPE_LABELS.homePage
        : `${TYPE_LABELS[document._type]} "${preview.shareTitle}"`,
    title: preview.title,
    description: preview.descriptionIsDefault ? undefined : preview.description,
  }
}

/** Text compared the way a reader sees it: trimmed, single spaces, any case. */
function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US')
}

/** "a", "a and b", "a, b and c", or "a, b, c and 2 more". */
function listPages(pages: OtherPage[]): string {
  const labels = pages.slice(0, 3).map((page) => page.label)
  if (pages.length > 3) labels.push(`${pages.length - 3} more`)
  return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}` : (labels[0] ?? '')
}

/** The share of an image of this size that a 1200x630 link preview shows. */
export function previewImageShare(size: {width: number; height: number}): number {
  const ratio = size.width / size.height
  const preview = OG_IMAGE_WIDTH / OG_IMAGE_HEIGHT
  return Math.min(ratio, preview) / Math.max(ratio, preview)
}

/**
 * Best-practice checks of what the page will output: Semrush Site Audit's title limits, Google's
 * advice on title links and snippets (a title and a description of its own on every page, the
 * site name once), and the Open Graph image (1200x630, with alternative text). `others` are the
 * other published pages; without them the title and description are not compared with theirs.
 */
export function seoChecks(preview: SeoPreview, others?: OtherPage[]): SeoCheck[] {
  const checks: SeoCheck[] = []
  const titleLength = preview.title.length
  checks.push(
    titleLength > TITLE_MAX_LENGTH
      ? {
          ok: false,
          field: 'title',
          text: `The page title is ${titleLength} characters. Search engines usually cut titles longer than ${TITLE_MAX_LENGTH}: shorten the SEO title.`,
        }
      : titleLength <= TITLE_MIN_LENGTH
        ? {
            ok: false,
            field: 'title',
            text: `The page title is only ${titleLength} characters. Use more than ${TITLE_MIN_LENGTH}.`,
          }
        : {
            ok: true,
            field: 'title',
            text: `The page title is ${titleLength} characters (at most ${TITLE_MAX_LENGTH}).`,
          },
  )
  const siteName = preview.siteName
  if (
    siteName &&
    preview.shareTitle !== siteName &&
    normalized(preview.shareTitle).includes(normalized(siteName))
  ) {
    checks.push({
      ok: false,
      field: 'title',
      text: `The title contains the site name, which the site adds after it, so "${preview.title}" names it twice. Write an SEO title without it.`,
    })
  }
  // Unlisted pages are not in search results, so they cannot compete with another page.
  const compared = preview.noIndex ? [] : (others ?? [])
  const sameTitle = compared.filter((page) => normalized(page.title) === normalized(preview.title))
  if (sameTitle.length) {
    checks.push({
      ok: false,
      field: 'title',
      text: `${capitalize(listPages(sameTitle))} ${sameTitle.length > 1 ? 'have' : 'has'} the same page title. Give each page its own title, so search results tell them apart: write an SEO title for this one.`,
    })
  }
  const descriptionLength = preview.description.length
  checks.push(
    descriptionLength === 0
      ? {
          ok: false,
          field: 'description',
          text: 'There is no description: add one, or a site description in Site settings.',
        }
      : descriptionLength > DESCRIPTION_MAX_LENGTH
        ? {
            ok: false,
            field: 'description',
            text: `The description is ${descriptionLength} characters. Search engines usually cut it after about ${DESCRIPTION_MAX_LENGTH}: write a shorter SEO description.`,
          }
        : {
            ok: true,
            field: 'description',
            text: `The description is ${descriptionLength} characters (at most ${DESCRIPTION_MAX_LENGTH}).`,
          },
  )
  if (preview.descriptionIsDefault && !preview.noIndex) {
    checks.push({
      ok: false,
      field: 'description',
      text: "The description is the site's default, which other pages share. Search engines flag duplicate descriptions: write one for this page.",
    })
  }
  const sameDescription =
    preview.descriptionIsDefault || !preview.description
      ? []
      : compared.filter(
          (page) =>
            page.description !== undefined &&
            normalized(page.description) === normalized(preview.description),
        )
  if (sameDescription.length) {
    checks.push({
      ok: false,
      field: 'description',
      text: `${capitalize(listPages(sameDescription))} ${sameDescription.length > 1 ? 'have' : 'has'} the same description. Google recommends a description of its own for each page: write an SEO description for this one.`,
    })
  }
  const image = preview.image
  if (!image) {
    checks.push({
      ok: false,
      field: 'image',
      text: 'No image: link previews show none. Add an SEO image, or a default social image in Site settings.',
    })
  } else {
    // Where to fix the image, when it is not the SEO image itself.
    const fixIt = {
      seo: '',
      page: " It is the page's own image: change it where it is set, or add an SEO image.",
      author: " It is the author's photo: change it in their Person document, or add an SEO image.",
      default: ' It is the default social image: change it in Site settings, or add an SEO image.',
    }[image.origin]
    // A page kept out of search results is rarely shared, so the site's image is enough there.
    if (image.isDefault && !preview.noIndex) {
      checks.push({
        ok: false,
        field: 'image',
        text: "No image of its own: link previews show the site's default image. Add an SEO image.",
      })
    }
    const original = image.original
    if (original && (original.width < OG_IMAGE_WIDTH || original.height < OG_IMAGE_HEIGHT)) {
      checks.push({
        ok: false,
        field: 'image',
        text: `The image is ${original.width}x${original.height}. Link previews look best from ${OG_IMAGE_WIDTH}x${OG_IMAGE_HEIGHT} up.${fixIt}`,
      })
    }
    const size = image.cropped ?? original
    const share = size && previewImageShare(size)
    if (size && share !== undefined && share < MIN_PREVIEW_IMAGE_SHARE && !image.hasHotspot) {
      checks.push({
        ok: false,
        field: 'image',
        text: `Link previews are ${OG_IMAGE_WIDTH}x${OG_IMAGE_HEIGHT}, so they show only ${Math.round(share * 100)}% of this ${size.width}x${size.height} image, cut from its centre. Set the image's hotspot to choose that part, or use a wider image.${fixIt}`,
      })
    }
    checks.push(
      !image.alt
        ? {
            ok: false,
            field: 'image',
            text: `The image has no alternative text: the page title is used for og:image:alt. Add alt text to the image.${fixIt}`,
          }
        : looksLikeFileName(image.alt)
          ? {
              ok: false,
              field: 'image',
              text: `The image's alternative text, "${image.alt}", looks like a file name. Describe what the image shows.${fixIt}`,
            }
          : {ok: true, field: 'image', text: 'The image has alternative text (og:image:alt).'},
    )
  }
  checks.push(
    preview.favicon
      ? {ok: true, text: 'Google shows the favicon from Site settings next to the site name.'}
      : {
          ok: false,
          text: 'Site settings has no favicon: Google shows a generic globe next to the site name. Upload one there.',
        },
  )
  if (preview.noIndex) {
    checks.push({
      ok: true,
      text: 'The page asks search engines not to index it (robots noindex).',
    })
  }
  return checks
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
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
  const image = preview.image
  const imageAlt = image?.alt ?? preview.shareTitle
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
    meta('property', 'og:site_name', preview.siteName),
    meta('property', 'og:locale', LOCALE),
    ...(image
      ? [
          meta('property', 'og:image', image.url),
          meta('property', 'og:image:width', image.width),
          meta('property', 'og:image:height', image.height),
          meta('property', 'og:image:alt', imageAlt),
        ]
      : []),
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
    meta('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', preview.shareTitle),
    meta('name', 'twitter:description', preview.description),
    ...(image
      ? [meta('name', 'twitter:image', image.url), meta('name', 'twitter:image:alt', imageAlt)]
      : []),
  ].join('\n')
}
