import {CheckmarkCircleIcon} from '@sanity/icons/CheckmarkCircle'
import {CopyIcon} from '@sanity/icons/Copy'
import {EarthGlobeIcon} from '@sanity/icons/EarthGlobe'
import {LaunchIcon} from '@sanity/icons/Launch'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Button, Card, Flex, Stack, Tab, TabList, TabPanel, Text} from '@sanity/ui'
import {type CSSProperties, type ReactNode, useEffect, useMemo, useState} from 'react'
import {getPublishedId, type ObjectInputProps, type Path, useClient, useFormValue} from 'sanity'

import {API_VERSION} from '../lib/constants'
import {
  cropRect,
  documentPath,
  documentSection,
  type ImageFieldValue,
  isSeoDocumentType,
  metaTagsHtml,
  OG_IMAGE_HEIGHT,
  type OtherPage,
  OG_IMAGE_WIDTH,
  seoChecks,
  type SeoFieldsValue,
  type SeoPreview as SeoPreviewValue,
  seoPreview,
  type SeoDocumentType,
  type SeoPreviewSource,
  shareImageSource,
  type SiteSeo,
  staticPagePreview,
} from '../lib/seo-defaults'
import {
  articleJsonLd,
  homePageJsonLd,
  type JsonLd,
  PERSON_IMAGE_SIZE,
  type PersonInfo,
  STRUCTURED_DATA_IMAGE_SIZES,
} from '../lib/structured-data'
import {
  otherPages,
  type PublishedPage,
  SEO_DOCUMENT_TYPES,
  SEO_PAGES_QUERY,
} from '../schemaTypes/shared/seo-validation'
import {useSiteFavicon, useSiteSeo, useStaticPage} from './useSiteSettings'

/**
 * Input of the `seo` object: its fields, then a preview of what the page shows search engines and
 * link previews, like metatags.io, and its structured data. It follows the document as it is
 * edited, so changing the title, intro, slug or an image updates it at once, and it uses the
 * site's defaults (Site settings) while the SEO fields are empty.
 */
export function SeoInput(props: ObjectInputProps) {
  return (
    <Stack gap={5}>
      {props.renderDefault(props)}
      <SeoPreviewPanel path={props.path} />
    </Stack>
  )
}

/** A person document's fields that the preview uses. */
interface PersonValue {
  firstName?: string | null
  lastName?: string | null
  jobTitle?: string | null
  location?: string | null
  github?: string | null
  image?: ImageFieldValue | null
}

interface RelatedValues {
  /** The document's own author. */
  author?: PersonValue | null
  /** The home page's author, who stands in for a post without one. */
  owner?: PersonValue | null
  /** Titles of the project's technologies, in their stored order. */
  technologies?: string[]
}

/**
 * Values from other documents that the page shows: the author (the home page shares the author's
 * photo, and structured data names the author) and a project's technologies. Like the site, it
 * reads published documents.
 */
function useRelatedValues(
  enabled: boolean,
  authorRef: string | undefined,
  technologyRefs: string[],
): RelatedValues {
  const client = useClient({apiVersion: API_VERSION})
  const [values, setValues] = useState<RelatedValues>({})
  const technologyKey = technologyRefs.join(',')
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const person = '{firstName, lastName, jobTitle, location, github, image}'
    const technologyIds = technologyKey ? technologyKey.split(',') : []
    client
      .fetch<{
        author: PersonValue | null
        owner: PersonValue | null
        technologies: {_id: string; title?: string | null}[]
      }>(
        `{
          "author": *[_id == $author][0]${person},
          "owner": *[_id == "homePage"][0].author->${person},
          "technologies": *[_id in $technologies]{_id, title}
        }`,
        {author: authorRef ?? '', technologies: technologyIds},
        {tag: 'seo-preview.related', perspective: 'published'},
      )
      .then((result) => {
        if (cancelled) return
        // In the project's order, without missing or unpublished technologies (as the site lists them).
        const titles = new Map(result.technologies.map((t) => [t._id, t.title?.trim()]))
        setValues({
          author: result.author,
          owner: result.owner,
          technologies: technologyIds.flatMap((id) => {
            const title = titles.get(id)
            return title ? [title] : []
          }),
        })
      })
      .catch((error: unknown) => console.error('SEO preview related documents', error))
    return () => {
      cancelled = true
    }
  }, [enabled, authorRef, technologyKey, client])
  return values
}

/**
 * The other published pages, which the checks compare this page's title and description with, as
 * its warnings do (schemaTypes/shared/seo-validation.ts). Undefined until they are loaded, and for
 * a page in Site settings.
 */
function useOtherPages(
  enabled: boolean,
  documentId: string | undefined,
  site: SiteSeo,
): OtherPage[] | undefined {
  const client = useClient({apiVersion: API_VERSION})
  const [pages, setPages] = useState<PublishedPage[]>()
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    client
      .fetch<PublishedPage[]>(
        SEO_PAGES_QUERY,
        {types: SEO_DOCUMENT_TYPES},
        {tag: 'seo-preview.pages', perspective: 'published'},
      )
      .then((result) => {
        if (!cancelled) setPages(result)
      })
      .catch((error: unknown) => console.error('SEO preview other pages', error))
    return () => {
      cancelled = true
    }
  }, [enabled, client])
  return enabled && pages && documentId
    ? otherPages(pages, getPublishedId(documentId), site)
    : undefined
}

function hasAsset(image: ImageFieldValue | null | undefined): image is ImageFieldValue {
  return typeof image?.asset?._ref === 'string'
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

const PLATFORMS = [
  'Google',
  'X',
  'Facebook',
  'LinkedIn',
  'Pinterest',
  'Slack',
  'Tags',
  'Structured data',
] as const
type Platform = (typeof PLATFORMS)[number]

type PreviewDocument = SeoPreviewSource & {
  _id?: string
  _updatedAt?: string
  author?: {_ref?: string}
  technologies?: {_ref?: string}[]
}

function SeoPreviewPanel({path}: {path: Path}) {
  const document = useFormValue([]) as PreviewDocument | undefined
  const seo = useFormValue(path) as SeoFieldsValue | undefined
  const client = useClient({apiVersion: API_VERSION})
  const site = useSiteSeo()
  const favicon = useSiteFavicon()
  const staticPage = useStaticPage(path)
  const type = document?._type
  // Pages in Site settings have no author or technologies.
  const related = useRelatedValues(
    isSeoDocumentType(type),
    isSeoDocumentType(type) ? document?.author?._ref : undefined,
    type === 'project'
      ? (document?.technologies ?? []).flatMap((t) => (t._ref ? [t._ref] : []))
      : [],
  )
  const others = useOtherPages(isSeoDocumentType(type), document?._id, site)
  const [platform, setPlatform] = useState<Platform>('Google')

  const builder = useMemo(() => {
    const {projectId, dataset} = client.config()
    return createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
  }, [client])
  const crop = (image: ImageFieldValue, size: {width: number; height: number}) =>
    builder.image(image).width(size.width).height(size.height).fit('crop').format('jpg').url()
  const imageUrl = (image: ImageFieldValue) =>
    crop(image, {width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT})
  // The site's 96x96 favicon PNG (squareIconUrl in sanity/lib/image.ts): the crop, padded to a
  // square with transparent space. The rect stops @sanity/image-url cropping it to a square first.
  const faviconRect = favicon && cropRect(favicon)
  const faviconUrl =
    favicon && faviconRect
      ? builder
          .image(favicon)
          .rect(faviconRect.left, faviconRect.top, faviconRect.width, faviconRect.height)
          .width(96)
          .height(96)
          .fit('fill')
          .bg('00000000')
          .format('png')
          .url()
      : undefined

  let preview: SeoPreviewValue
  let structuredData: JsonLd | undefined
  if (staticPage) {
    preview = staticPagePreview(staticPage, seo, {site, imageUrl, faviconUrl})
  } else if (document && isSeoDocumentType(type)) {
    const authorImage = related.author?.image ?? undefined
    preview = seoPreview({...document, _type: type}, {site, authorImage, imageUrl, faviconUrl})
    structuredData = documentStructuredData({
      document: {...document, _type: type},
      preview,
      site,
      related,
      personImageUrl: (image) => crop(image, PERSON_IMAGE_SIZE),
      articleImageUrls: (image) => STRUCTURED_DATA_IMAGE_SIZES.map((size) => crop(image, size)),
    })
  } else {
    return null
  }

  return (
    <Card border radius={2} padding={4}>
      <Stack gap={4}>
        <Stack gap={2}>
          <Text size={1} weight="semibold">
            Preview
          </Text>
          <Text size={1} muted>
            What this page shows in search results and link previews, from the values in this form
            (saved or not) and the published Site settings. Empty SEO fields use the defaults shown
            in grey above. Each check that fails is also a warning on its field; warnings never stop
            publishing.
          </Text>
        </Stack>
        <Checks preview={preview} others={staticPage ? undefined : others} />
        <TabList gap={1}>
          {PLATFORMS.map((name) => (
            <Tab
              key={name}
              id={`seo-preview-tab-${name}`}
              aria-controls={`seo-preview-panel-${name}`}
              label={name}
              selected={platform === name}
              onClick={() => setPlatform(name)}
            />
          ))}
        </TabList>
        <TabPanel
          id={`seo-preview-panel-${platform}`}
          aria-labelledby={`seo-preview-tab-${platform}`}
        >
          <PlatformPreview platform={platform} preview={preview} structuredData={structuredData} />
        </TabPanel>
        <Debuggers url={preview.url} />
      </Stack>
    </Card>
  )
}

/**
 * The JSON-LD the site outputs for this document (lib/structuredData.ts and the pages that use it),
 * or undefined for a page without any (flex pages).
 */
function documentStructuredData({
  document,
  preview,
  site,
  related,
  personImageUrl,
  articleImageUrls,
}: {
  document: PreviewDocument & {_type: SeoDocumentType}
  preview: SeoPreviewValue
  site: SiteSeo
  related: RelatedValues
  personImageUrl: (image: ImageFieldValue) => string
  articleImageUrls: (image: ImageFieldValue) => string[]
}): JsonLd | undefined {
  const person = (value: PersonValue | null | undefined): PersonInfo | undefined =>
    value
      ? {
          ...value,
          imageUrl: hasAsset(value.image) ? personImageUrl(value.image) : undefined,
        }
      : undefined
  const slug =
    typeof document.slug === 'object' && document.slug !== null
      ? text((document.slug as {current?: unknown}).current)
      : undefined
  switch (document._type) {
    case 'homePage':
      return homePageJsonLd(site, {
        title: preview.shareTitle,
        description: text(document.seo?.description),
        person: person(related.author),
      })
    case 'blogPost':
    case 'project': {
      // Only the page's own image: never the site's default.
      const image = shareImageSource(document)
      return articleJsonLd(site, {
        type: document._type === 'blogPost' ? 'BlogPosting' : 'Article',
        path: documentPath(document._type, slug),
        headline: preview.shareTitle,
        // The SEO description, else the intro: never the site description.
        description: text(document.seo?.description) ?? text(document.intro),
        images: image ? articleImageUrls(image) : [],
        datePublished: text(document.date),
        dateModified: document._updatedAt,
        section: documentSection(site, document._type),
        keywords: document._type === 'project' ? related.technologies : undefined,
        author: person(related.author ?? related.owner),
      })
    }
    default:
      return undefined
  }
}

/** The best-practice checks; each that fails is also a warning on its SEO field. */
function Checks({preview, others}: {preview: SeoPreviewValue; others?: OtherPage[]}) {
  return (
    <Stack gap={2}>
      {seoChecks(preview, others).map((check) => (
        <Card key={check.text} padding={2} radius={2} tone={check.ok ? 'positive' : 'caution'}>
          <Flex gap={2} align="flex-start">
            <Text size={1}>{check.ok ? <CheckmarkCircleIcon /> : <WarningOutlineIcon />}</Text>
            <Box flex={1}>
              <Text size={1}>{check.text}</Text>
            </Box>
          </Flex>
        </Card>
      ))}
    </Stack>
  )
}

function PlatformPreview({
  platform,
  preview,
  structuredData,
}: {
  platform: Platform
  preview: SeoPreviewValue
  structuredData: JsonLd | undefined
}) {
  switch (platform) {
    case 'Google':
      return <GooglePreview preview={preview} />
    case 'X':
      return <XPreview preview={preview} />
    case 'Facebook':
      return <FacebookPreview preview={preview} />
    case 'LinkedIn':
      return <LinkedInPreview preview={preview} />
    case 'Pinterest':
      return <PinterestPreview preview={preview} />
    case 'Slack':
      return <SlackPreview preview={preview} />
    case 'Tags':
      return <TagsPreview preview={preview} />
    case 'Structured data':
      return <StructuredDataPreview data={structuredData} url={preview.url} />
  }
}

/** Host name of the page URL, as previews print it. */
function domain(url: string): string {
  return new URL(url).host
}

/** Text cut after `max` characters with an ellipsis, as search results and cards cut it. */
function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value
}

const SANS = 'Helvetica, Arial, sans-serif'

/** The platforms are shown in their own light colours, whatever the Studio's theme. */
function Surface({children, width = 520}: {children: ReactNode; width?: number}) {
  return (
    <div
      style={{
        background: '#ffffff',
        padding: 16,
        borderRadius: 8,
        maxWidth: width,
        color: '#1d2129',
      }}
    >
      {children}
    </div>
  )
}

function ShareImage({preview, style}: {preview: SeoPreviewValue; style?: CSSProperties}) {
  const box: CSSProperties = {display: 'block', width: '100%', aspectRatio: '1.91 / 1', ...style}
  if (!preview.image) {
    return (
      <div
        style={{
          ...box,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#e4e6eb',
          color: '#606770',
          fontSize: 13,
        }}
      >
        No image
      </div>
    )
  }
  return (
    <img
      src={preview.image.url}
      alt={preview.image.alt ?? preview.shareTitle}
      style={{...box, objectFit: 'cover'}}
    />
  )
}

function clamp(lines: number): CSSProperties {
  return {
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  }
}

function GooglePreview({preview}: {preview: SeoPreviewValue}) {
  const url = new URL(preview.url)
  const crumbs = [url.origin, ...url.pathname.split('/').filter(Boolean)].join(' › ')
  return (
    <Surface width={640}>
      <div style={{fontFamily: 'Arial, sans-serif', maxWidth: 600}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6}}>
          {/* Google shows the site's favicon in a circle, or a globe when it has none. */}
          <div
            style={{
              width: 28,
              height: 28,
              flexShrink: 0,
              borderRadius: '50%',
              background: '#ffffff',
              border: '1px solid #dadce0',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              color: '#4d5156',
            }}
          >
            {preview.favicon ? (
              <img
                src={preview.favicon}
                alt=""
                width={18}
                height={18}
                style={{display: 'block', objectFit: 'contain'}}
              />
            ) : (
              <EarthGlobeIcon aria-label="No favicon" />
            )}
          </div>
          <div style={{lineHeight: 1.3}}>
            <div style={{fontSize: 14, color: '#202124'}}>{preview.siteName}</div>
            <div style={{fontSize: 12, color: '#4d5156'}}>{crumbs}</div>
          </div>
        </div>
        <div
          style={{
            fontSize: 20,
            lineHeight: 1.3,
            color: '#1a0dab',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {preview.title}
        </div>
        <div style={{fontSize: 14, lineHeight: 1.58, color: '#4d5156', ...clamp(2)}}>
          {preview.noIndex ? (
            <em>Not shown: the page is unlisted and asks search engines not to index it.</em>
          ) : (
            truncate(preview.description, 160)
          )}
        </div>
      </div>
    </Surface>
  )
}

function XPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Surface>
      <div style={{fontFamily: SANS}}>
        <div
          style={{
            position: 'relative',
            borderRadius: 16,
            overflow: 'hidden',
            border: '1px solid #cfd9de',
          }}
        >
          <ShareImage preview={preview} />
          <div
            style={{
              position: 'absolute',
              left: 12,
              bottom: 12,
              right: 12,
              display: 'flex',
            }}
          >
            <span
              style={{
                background: 'rgba(0, 0, 0, 0.77)',
                color: '#ffffff',
                fontSize: 13,
                padding: '2px 6px',
                borderRadius: 4,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {preview.shareTitle}
            </span>
          </div>
        </div>
        <div style={{fontSize: 13, color: '#536471', marginTop: 4}}>From {domain(preview.url)}</div>
      </div>
    </Surface>
  )
}

function FacebookPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Surface>
      <div style={{fontFamily: SANS, border: '1px solid #dadde1'}}>
        <ShareImage preview={preview} />
        <div style={{background: '#f2f3f5', padding: '10px 12px', borderTop: '1px solid #dadde1'}}>
          <div style={{fontSize: 12, color: '#606770', textTransform: 'uppercase'}}>
            {domain(preview.url)}
          </div>
          <div
            style={{fontSize: 16, fontWeight: 600, color: '#1d2129', margin: '3px 0', ...clamp(2)}}
          >
            {preview.shareTitle}
          </div>
          <div style={{fontSize: 14, color: '#606770', ...clamp(1)}}>{preview.description}</div>
        </div>
      </div>
    </Surface>
  )
}

function LinkedInPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Surface>
      <div
        style={{fontFamily: SANS, border: '1px solid #e0dfdc', borderRadius: 2, overflow: 'hidden'}}
      >
        <ShareImage preview={preview} />
        <div style={{background: '#eef3f8', padding: '8px 12px'}}>
          <div style={{fontSize: 14, fontWeight: 600, color: 'rgba(0, 0, 0, 0.9)', ...clamp(2)}}>
            {preview.shareTitle}
          </div>
          <div style={{fontSize: 12, color: 'rgba(0, 0, 0, 0.6)', marginTop: 2}}>
            {domain(preview.url)}
          </div>
        </div>
      </div>
    </Surface>
  )
}

/**
 * A pin in the grid, then, for blog posts and projects (og:type article, so article Rich Pins), the
 * pin's own page, which also shows the description. Pinterest's docs say an article pin has a
 * headline, author and description, but not how its page lays them out; the author is left out
 * because the site's article:author is a URL, not a name.
 */
function PinterestPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Stack gap={3}>
      <Text size={1} muted>
        In the grid of pins:
      </Text>
      <Surface width={280}>
        <div style={{fontFamily: SANS, width: 236}}>
          <ShareImage preview={preview} style={{borderRadius: 16}} />
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#111111',
              padding: '8px 6px 0',
              ...clamp(2),
            }}
          >
            {preview.shareTitle}
          </div>
        </div>
      </Surface>
      {preview.ogType === 'article' ? (
        <>
          <Text size={1} muted>
            On the pin's own page, as an article Rich Pin, with the description:
          </Text>
          <PinterestPinPage preview={preview} />
        </>
      ) : (
        <Text size={1} muted>
          Only blog posts and projects are article Rich Pins, whose own page also shows the
          description.
        </Text>
      )}
    </Stack>
  )
}

/** An article Rich Pin's own page: the image beside the site's domain, the title and description. */
function PinterestPinPage({preview}: {preview: SeoPreviewValue}) {
  const column: CSSProperties = {flex: '1 1 200px', minWidth: 0}
  return (
    <Surface>
      <div
        style={{
          fontFamily: SANS,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          gap: 16,
        }}
      >
        <div style={column}>
          <ShareImage preview={preview} style={{borderRadius: 16}} />
        </div>
        <div style={column}>
          <div style={{fontSize: 12, color: '#5f5f5f', textDecoration: 'underline'}}>
            {domain(preview.url)}
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 600,
              lineHeight: 1.25,
              color: '#111111',
              margin: '6px 0 8px',
            }}
          >
            {preview.shareTitle}
          </div>
          <div style={{fontSize: 14, lineHeight: 1.45, color: '#111111'}}>
            {preview.description}
          </div>
        </div>
      </div>
    </Surface>
  )
}

function SlackPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Surface>
      <div style={{fontFamily: SANS, borderLeft: '4px solid #dddddd', paddingLeft: 12}}>
        <div style={{fontSize: 14, fontWeight: 700, color: '#1d1c1d'}}>{preview.siteName}</div>
        <div style={{fontSize: 15, fontWeight: 700, color: '#1264a3', margin: '2px 0'}}>
          {preview.shareTitle}
        </div>
        <div style={{fontSize: 15, color: '#1d1c1d', lineHeight: 1.45}}>{preview.description}</div>
        <ShareImage preview={preview} style={{maxWidth: 360, borderRadius: 8, marginTop: 8}} />
      </div>
    </Surface>
  )
}

function TagsPreview({preview}: {preview: SeoPreviewValue}) {
  const html = metaTagsHtml(preview)
  const [copied, setCopied] = useState(false)
  return (
    <Stack gap={3}>
      <Flex justify="space-between" align="center">
        <Text size={1} muted>
          The tags the site puts in this page&apos;s &lt;head&gt;.
        </Text>
        <Button
          mode="ghost"
          fontSize={1}
          padding={2}
          icon={CopyIcon}
          text={copied ? 'Copied' : 'Copy'}
          onClick={() => {
            void navigator.clipboard.writeText(html).then(() => setCopied(true))
          }}
        />
      </Flex>
      <Card padding={3} radius={2} tone="transparent" border overflow="auto">
        <pre
          style={{
            margin: 0,
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          {html}
        </pre>
      </Card>
    </Stack>
  )
}

function StructuredDataPreview({data, url}: {data: JsonLd | undefined; url: string}) {
  const [copied, setCopied] = useState(false)
  if (!data) {
    return (
      <Text size={1} muted>
        This page has no structured data. The site adds it to the home page, blog posts and
        projects.
      </Text>
    )
  }
  const json = JSON.stringify(data, null, 2)
  return (
    <Stack gap={3}>
      <Flex justify="space-between" align="center" gap={2}>
        <Text size={1} muted>
          The JSON-LD the site puts in this page (schema.org), from this form and the published Site
          settings and author. The Google Rich Results Test below checks it once the page is
          published.
        </Text>
        <Button
          mode="ghost"
          fontSize={1}
          padding={2}
          icon={CopyIcon}
          text={copied ? 'Copied' : 'Copy'}
          onClick={() => {
            void navigator.clipboard.writeText(json).then(() => setCopied(true))
          }}
        />
      </Flex>
      <Card padding={3} radius={2} tone="transparent" border overflow="auto">
        <pre
          aria-label={`Structured data of ${url}`}
          style={{
            margin: 0,
            fontFamily: 'ui-monospace, Menlo, monospace',
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          {json}
        </pre>
      </Card>
    </Stack>
  )
}

/** The platforms' own validators, which read the published page. */
function Debuggers({url}: {url: string}) {
  const encoded = encodeURIComponent(url)
  const links = [
    {
      title: 'Facebook Sharing Debugger',
      href: `https://developers.facebook.com/tools/debug/?q=${encoded}`,
    },
    {
      title: 'LinkedIn Post Inspector',
      href: `https://www.linkedin.com/post-inspector/inspect/${encoded}`,
    },
    {
      title: 'Google Rich Results Test',
      href: `https://search.google.com/test/rich-results?url=${encoded}`,
    },
  ]
  return (
    <Stack gap={2}>
      <Text size={1} muted>
        Check the published page with the official debuggers:
      </Text>
      <Flex gap={2} wrap="wrap">
        {links.map((link) => (
          <Button
            key={link.title}
            as="a"
            href={link.href}
            target="_blank"
            rel="noreferrer"
            mode="ghost"
            fontSize={1}
            padding={2}
            iconRight={LaunchIcon}
            text={link.title}
          />
        ))}
      </Flex>
    </Stack>
  )
}
