import type { CSSProperties, ReactNode } from 'react'
import { PortableText, type PortableTextBlock, type PortableTextComponentProps, type PortableTextComponents } from '@portabletext/react'
import { stegaClean } from '@sanity/client/stega'

import { getHeadings } from '@/lib/portableText'
import { hasAsset, imageUrl, scaledDimensions } from '@/sanity/lib/image'
import type { PortableTextBodyValue } from '@/sanity/lib/types'
import type { BLOG_POST_QUERY_RESULT } from '@/sanity.types'

import { ImageCarousel, type CarouselItem } from '../media/ImageCarousel.tsx'
import { ModelViewer } from '../media/ModelViewer.tsx'
import { YouTubeEmbed } from '../media/YouTubeEmbed.tsx'
import { CodeBlock, INLINE_CODE_STYLE } from './CodeBlock.tsx'
import { HeadingAnchor } from './HeadingAnchor.tsx'
import { MediaWrap } from './MediaWrap.tsx'
import { Cite, LinkList, Sources, type SourceItem } from './Sources.tsx'

/*
 * Post body, from app/components/PortableTextBody, which REP-242 replaced with this: paragraphs
 * (1rem margins), bullet and numbered lists (their markers drawn again, see bodyListStyle),
 * headings with a "#" that appears on hover, code blocks, images, dividers, videos, YouTube embeds
 * and 3D models.
 *
 * The export's RichText took its own list of blocks with HTML strings. This port takes the Sanity
 * body itself (Portable Text, as `portableTextItemProjection` in sanity/lib/queries.ts projects
 * it) and renders it with @portabletext/react, so it can show a real post (REP-273). Each custom
 * block uses the design system's piece: `code` → CodeBlock, `imageBlock` and `video` → MediaWrap
 * (laid out by the block's Layout setting in Sanity: left and right put the paragraphs after it
 * around it, full width puts it on its own; its Caption shows under it), `stlModel` →
 * ModelViewer, `youtube` → YouTubeEmbed, `divider` → <hr>, `carousel` (blog post and project
 * bodies) → ImageCarousel, `sources` → Sources and the `cite` in text → Cite (blog post and project
 * bodies, SOURCES: see `citations`), `linkList` → LinkList (blog post and project bodies, LINKLIST).
 *
 * It renders on the server like PortableTextBody did; only the heading's "#" (HeadingAnchor) and
 * the media pieces run in the browser. Text keeps its stega characters, so Visual Editing can
 * still point at each block; values that go into attributes or code are cleaned.
 */
/** The same body fetched with `stega: false`: its strings are plain. */
type PlainBodyValue = NonNullable<NonNullable<BLOG_POST_QUERY_RESULT>['body']>

export interface RichTextProps {
  /** A Portable Text body (blog post, project or flex page `body`, a bio, a service description), with or without stega. Renders nothing when empty. */
  value: PortableTextBodyValue | PlainBodyValue | null | undefined
}

type BodyItem = NonNullable<RichTextProps['value']>[number]
type TextBlock = Extract<BodyItem, { _type: 'block' }>
type ImageBlock = Extract<BodyItem, { _type: 'imageBlock' }>
type VideoItem = Extract<BodyItem, { _type: 'video' }>
type CarouselBlock = Extract<BodyItem, { _type: 'carousel' }>
type CodeItem = Extract<BodyItem, { _type: 'code' }>
type SourcesBlock = Extract<BodyItem, { _type: 'sources' }>
type LinkListBlock = Extract<BodyItem, { _type: 'linkList' }>
type CiteItem = Extract<NonNullable<TextBlock['children']>[number], { _type: 'cite' }>
type MarkDefinition = NonNullable<TextBlock['markDefs']>[number]
type LinkDefinition = Extract<MarkDefinition, { _type: 'link' }>
type InternalLinkDefinition = Extract<MarkDefinition, { _type: 'internalLink' }>
type FileLinkDefinition = Extract<MarkDefinition, { _type: 'fileLink' }>

/**
 * A left or right image or video with the paragraphs, headings, lists, code and link lists that flow
 * around it (MediaWrap). Made by `withMediaWraps`. `blocks` is empty when nothing that wraps comes
 * next: the media then sits on its side on its own.
 */
interface MediaWrapItem {
  _type: 'richTextMediaWrap'
  _key: string
  media: ImageBlock | VideoItem
  align: 'left' | 'right'
  blocks: Array<WrappableItem>
}

/** What a left or right image or video wraps (see isWrappable). */
type WrappableItem = TextBlock | CodeItem | LinkListBlock

/** Widest rendition of an inline image, the same width PortableTextBody used. */
const INLINE_IMAGE_WIDTH = 800

/** Widest rendition of a carousel image in the enlarged view. */
const ENLARGED_IMAGE_WIDTH = 2400

/** Room left above a heading its #anchor scrolls to, so the sticky site header doesn't cover it. */
const HEADING_SCROLL_MARGIN = 100

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

const INTERNAL_LINK_PATHS: Record<string, (slug: string) => string> = {
  blogPost: (slug) => `/blog/${slug}`,
  project: (slug) => `/projects/${slug}`,
  flexPage: (slug) => `/flex/${slug}`,
}

/** Where an internal link goes: the home page, or a post, project or flex page by slug. Null if it points nowhere. */
function internalLinkHref(target: { _type?: string; slug?: string | null } | null | undefined): string | null {
  if (!target?._type) return null
  if (target._type === 'homePage') return '/'
  const slug = stegaClean(target.slug)
  const path = INTERNAL_LINK_PATHS[target._type]
  return slug && path ? path(slug) : null
}

/** True when a text block contains an annotation that renders as a link. */
function blockHasLink(block: {
  markDefs?: ReadonlyArray<{ _key: string }> | null
  children?: ReadonlyArray<{ _type: string; marks?: unknown }>
}): boolean {
  const linkKeys = new Set((block.markDefs ?? []).map((definition) => definition._key))
  return (block.children ?? []).some((child) => Array.isArray(child.marks) && child.marks.some((mark) => linkKeys.has(mark)))
}

function headingIdsByKey(value: NonNullable<RichTextProps['value']>): Map<string, string> {
  return new Map(getHeadings(value).map((heading) => [heading.key, heading.id]))
}

/** A plain paragraph (not a heading, quote or list item): the text a left or right image wraps. */
function isParagraph(item: BodyItem): item is TextBlock {
  return item._type === 'block' && (item.style ?? 'normal') === 'normal' && !item.listItem
}

/** A heading (h1 to h6). Beside media it wraps like a paragraph, so a section can start beside it. */
function isHeading(item: BodyItem): item is TextBlock {
  return item._type === 'block' && !item.listItem && /^h[1-6]$/.test(item.style ?? '')
}

/** A bullet or numbered list item. Beside media it wraps like a paragraph (see `wrapped` in components() for its bullets). */
function isListItem(item: BodyItem): item is TextBlock {
  return item._type === 'block' && Boolean(item.listItem)
}

/**
 * What a left or right image wraps (MEDIAWRAP): plain paragraphs, headings, list items, code blocks
 * and link lists. Beside the media a code block wraps its long lines; it moves below the media, full width,
 * only when the space beside it is too narrow for CODE_BESIDE_MEDIA_MIN_CHARACTERS (see `wrapped`
 * in components()). A link list sits beside the media in its own box (see `wrapped`).
 */
function isWrappable(item: BodyItem): item is WrappableItem {
  return isParagraph(item) || isHeading(item) || isListItem(item) || item._type === 'code' || item._type === 'linkList'
}

/**
 * The fewest characters a line of code beside media gets before the code block moves below the
 * media instead: narrower than this, wrapped code is hard to read. (On a phone the media is full
 * width anyway, so this is for columns just wider than a phone's.)
 */
const CODE_BESIDE_MEDIA_MIN_CHARACTERS = 30

/** Characters in a code block's longest line, a tab counted as the code block's 4 spaces. */
function longestCodeLine(code: string): number {
  return Math.max(0, ...code.replace(/\n$/, '').split('\n').map((line) => line.replace(/\t/g, '    ').trimEnd().length))
}

/** True for an image with its file, or a video with its converted MP4: media MediaWrap can show. */
function isShowableMedia(item: BodyItem): item is ImageBlock | VideoItem {
  if (item._type === 'imageBlock') return hasAsset(item)
  return item._type === 'video' && Boolean(stegaClean(item.url))
}

/**
 * Groups each left or right image or video with the paragraphs right after it, for MediaWrap.
 * Headings, code blocks, lists and link lists count as paragraphs here (isWrappable), so one of
 * those doesn't end the wrap and leave the rest of the text below the media. One with nothing to
 * wrap after it (another image or video, a carousel, the end of the body) still sits on its side,
 * alone, so its left or right setting always shows. A video without its layout (added before the
 * setting) is full width.
 */
function withMediaWraps(value: NonNullable<RichTextProps['value']>): Array<BodyItem | MediaWrapItem> {
  const out: Array<BodyItem | MediaWrapItem> = []
  for (let i = 0; i < value.length; i++) {
    const item = value[i]!
    const align = isShowableMedia(item) ? stegaClean(item.layout) : undefined
    if (!isShowableMedia(item) || (align !== 'left' && align !== 'right')) {
      out.push(item)
      continue
    }
    const blocks: Array<WrappableItem> = []
    for (let next = value[i + 1]; next && isWrappable(next); next = value[i + 1 + blocks.length]) blocks.push(next)
    out.push({ _type: 'richTextMediaWrap', _key: item._key, media: item, align, blocks })
    i += blocks.length
  }
  return out
}

/** Bullets by nesting level (disc, then circle, then square), as browsers draw nested lists. */
const BULLET_STYLES = ['disc', 'circle', 'square'] as const

/** Numbers by nesting level: 1. 2. 3., then a. b. c., then i. ii. iii. */
const NUMBER_STYLES = ['decimal', 'lower-alpha', 'lower-roman'] as const

/**
 * A body list's style: bullets or numbers by its nesting level, hanging in a 3ch indent (room for
 * "9." in the site's monospace font), and `margin` around a top-level list; one nested in a list
 * item has none.
 */
function bodyListStyle(listItem: 'bullet' | 'number', level: number, margin: string, display?: CSSProperties['display']): CSSProperties {
  const styles = listItem === 'bullet' ? BULLET_STYLES : NUMBER_STYLES
  return {
    margin: level > 1 ? 0 : margin,
    paddingLeft: '3ch',
    listStyleType: styles[(Math.max(level, 1) - 1) % styles.length],
    ...(display && level <= 1 ? { display } : {}),
  }
}

/** Space above and below a full-width image or video, and above a wrap. */
const MEDIA_MARGIN = 'var(--space-4) 0'

/**
 * MediaWrap's props for a body image: its 800px rendition, alt, caption and aspect ratio, so it
 * shows whole, never cropped. MediaWrap draws it as a photo, not dithered: body images are often
 * screenshots that have to stay readable (REP-242).
 */
function imageMedia(image: ImageBlock & { asset: { _ref: string } }) {
  const { width, height } = scaledDimensions(image, INLINE_IMAGE_WIDTH)
  return {
    kind: 'image' as const,
    src: imageUrl(image, INLINE_IMAGE_WIDTH),
    alt: stegaClean(image.alt) ?? '',
    caption: image.caption ?? undefined,
    mediaAspect: height / width,
    mediaMaxWidth: width,
  }
}

/**
 * MediaWrap's props for a body video: the converted MP4 from the Sanity CDN, autoplaying, muted and
 * looping, with the player controls, as the site's body videos always were.
 */
function videoMedia(video: VideoItem, url: string) {
  return { kind: 'video' as const, src: url, caption: video.caption ?? undefined, controls: true }
}

/** A full-width body image: centered, at most its 800px rendition wide, never cropped, its caption below. */
function BodyImage({ image }: { image: ImageBlock }) {
  if (!hasAsset(image)) {
    console.error(`RichText: image block ${image._key} has no image`)
    return null
  }
  return (
    <div style={{ margin: MEDIA_MARGIN }}>
      <MediaWrap align="full" {...imageMedia(image)} />
    </div>
  )
}

/**
 * A full-width body video, the block's converted MP4 in MediaWrap: the column's width, at most
 * 550px tall, and always the whole frame (a phone recording is letterboxed, never cropped), its
 * caption below. The query only gives a URL for a block whose `file` is its converted MP4 (video
 * contract v2), so a block that is still being converted, or whose conversion failed, renders
 * nothing: its `file` is then the original upload, which the site never serves. The Studio shows
 * the editor where each video stands, and a failed conversion blocks publishing.
 */
function VideoBlock({ video }: { video: VideoItem }) {
  const url = stegaClean(video.url)
  if (!url) {
    const status = stegaClean(video.status)
    if (!video.hasFile) {
      // Validation requires a file, but a draft can be saved without one, and the asset can be deleted.
      console.error(`RichText: video block ${video._key} has no video file`)
    } else if (status === 'failed') {
      console.error(`RichText: video block ${video._key} is not shown: its MP4 conversion failed`)
    } else {
      // A new upload: the video-to-mp4 Function is converting it, and SanityLive shows it when done.
      console.warn(`RichText: video block ${video._key} is not shown until its MP4 conversion is ready`)
    }
    return null
  }
  return (
    // Keyed by the URL: when a conversion finishes (and SanityLive re-renders the page with the
    // MP4), React mounts a new player instead of reusing the old one.
    <div key={url} style={{ margin: MEDIA_MARGIN }}>
      <MediaWrap align="full" {...videoMedia(video, url)} />
    </div>
  )
}

/**
 * A carousel's images and videos for ImageCarousel. An image: its file at 800px for the strip and
 * up to 2400px for the enlarged view, its alt text and caption. A video: its converted MP4 and
 * caption. Images without a file (a draft, a deleted asset) and videos whose MP4 isn't ready yet
 * are left out; a carousel with none left renders nothing.
 */
export function carouselImages(carousel: CarouselBlock): CarouselItem[] {
  const items: CarouselItem[] = []
  for (const image of carousel.images ?? []) {
    if (image._type === 'carouselVideo') {
      const src = stegaClean(image.url)
      if (src) items.push({ kind: 'video', key: image._key, src, caption: image.caption ?? undefined })
      else console.warn(`RichText: carousel ${carousel._key} video ${image._key} is not shown until its MP4 conversion is ready`)
      continue
    }
    if (!hasAsset(image)) {
      console.error(`RichText: carousel ${carousel._key} has an image (${image._key}) without a file`)
      continue
    }
    const { width, height } = scaledDimensions(image, INLINE_IMAGE_WIDTH)
    items.push({
      key: image._key,
      src: imageUrl(image, INLINE_IMAGE_WIDTH),
      largeSrc: imageUrl(image, ENLARGED_IMAGE_WIDTH),
      largeWidth: scaledDimensions(image, ENLARGED_IMAGE_WIDTH).width,
      width,
      height,
      alt: stegaClean(image.alt) ?? '',
      caption: image.caption ?? undefined,
    })
  }
  return items
}

/**
 * The body's citations (SOURCES, docs/sources-spec.md): each source's [n], by its place in the
 * body's Sources block (the Studio allows one), which Cites are the first of their source (the
 * target of its "↩ back"), and the Sources list itself.
 */
export interface Citations {
  /** `_key` of the body's Sources block, the one Cites point into. */
  blockKey?: string
  /** [n] of each source, by `_key`. */
  numbers: Map<string, number>
  /** `_key` of each source's first Cite in the body, in reading order. */
  firstCites: Set<string>
  /** The Sources block's items for Sources; a source nothing cites has `cited: false`. */
  items: SourceItem[]
}

export function citations(value: NonNullable<RichTextProps['value']>): Citations {
  const block = value.find((item): item is SourcesBlock => item._type === 'sources')
  const sources = (block?.sources ?? []).filter((item) => stegaClean(item.url) && item.title)
  const numbers = new Map(sources.map((item, i) => [item._key, i + 1]))
  const firstCites = new Set<string>()
  const cited = new Set<string>()
  for (const item of value) {
    if (item._type !== 'block') continue
    for (const child of item.children ?? []) {
      if (child._type !== 'cite') continue
      const key = stegaClean(child.source)
      if (!key || !numbers.has(key) || cited.has(key)) continue
      cited.add(key)
      firstCites.add(child._key)
    }
  }
  const items = sources.map((item) => ({
    title: item.title ?? '',
    url: stegaClean(item.url) ?? '',
    publisher: item.publisher ?? undefined,
    note: item.note ?? undefined,
    cited: cited.has(item._key),
  }))
  return { blockKey: block?._key, numbers, firstCites, items }
}

/**
 * A Link list's links for LinkList (LINKLIST, docs/link-list-spec.md): the title as the link text,
 * the URL without stega (LinkList shows a short form of it). Links missing either are left out.
 */
export function linkListItems(block: LinkListBlock): Array<{ title: string; url: string }> {
  return (block.links ?? []).flatMap((link) => {
    const url = stegaClean(link.url)
    return url && link.title ? [{ title: link.title, url }] : []
  })
}

function components(ids: Map<string, string>, cites: Citations): PortableTextComponents {
  // `margin`: 1rem above and below; beside media (MEDIAWRAP) none above, like a paragraph there.
  const heading = (level: HeadingLevel, margin = '1rem 0') =>
    function RichTextHeading({ value, children }: PortableTextComponentProps<PortableTextBlock>) {
      const Tag = `h${level}` as const
      const id = value._key ? ids.get(value._key) : undefined
      // A link inside a heading can't be wrapped in another link, so those headings only get an id
      // (PortableTextBody and the Wagtail renderer before it did the same).
      return (
        <Tag id={id} style={{ margin, scrollMarginTop: HEADING_SCROLL_MARGIN }}>
          {id && !blockHasLink(value) ? <HeadingAnchor id={id}>{children}</HeadingAnchor> : children}
        </Tag>
      )
    }

  const paragraph = ({ children }: { children?: ReactNode }) => <p style={{ margin: '1rem 0' }}>{children}</p>

  // Lists: the site's base styles (Tailwind's preflight) take away their bullets, numbers and
  // indent, so the body draws them itself (bodyListStyle), with 1rem above and below like a paragraph.
  const list = (margin: string, display?: CSSProperties['display']): PortableTextComponents['list'] => ({
    bullet: ({ value, children }) => <ul style={bodyListStyle('bullet', value.level, margin, display)}>{children}</ul>,
    number: ({ value, children }) => <ol style={bodyListStyle('number', value.level, margin, display)}>{children}</ol>,
  })

  const blocks = {
    normal: paragraph,
    // Body h1 stays an h1, as the site's renderer (PortableTextBody) rendered it.
    h1: heading(1),
    h2: heading(2),
    h3: heading(3),
    h4: heading(4),
    h5: heading(5),
    h6: heading(6),
  }

  const self: PortableTextComponents = {
    block: blocks,
    list: list('1rem 0'),
    marks: {
      // Inline code: the Code mark (`<>` in the Studio's toolbar, or text between backticks).
      code: ({ children }: { children: ReactNode }) => <code style={INLINE_CODE_STYLE}>{children}</code>,
      link: ({ value, children }: { value?: LinkDefinition; children: ReactNode }) => {
        const href = stegaClean(value?.href)
        if (!href) return <>{children}</>
        return value?.openInNewTab ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ) : (
          <a href={href}>{children}</a>
        )
      },
      internalLink: ({ value, children }: { value?: InternalLinkDefinition; children: ReactNode }) => {
        const href = internalLinkHref(value?.target)
        if (!href) {
          // Validation requires the reference, but it can point at a page that is not published yet.
          console.error(`RichText: internal link ${value?._key} points to a missing or unpublished page`)
          return <>{children}</>
        }
        return <a href={href}>{children}</a>
      },
      fileLink: ({ value, children }: { value?: FileLinkDefinition; children: ReactNode }) => {
        const href = stegaClean(value?.url)
        if (!href) {
          console.error(`RichText: file link ${value?._key} has no file`)
          return <>{children}</>
        }
        return <a href={href}>{children}</a>
      },
    },
    types: {
      code: ({ value }: { value: Extract<BodyItem, { _type: 'code' }> }) => (
        <CodeBlock code={stegaClean(value.code ?? '')} language={stegaClean(value.language) ?? undefined} />
      ),
      imageBlock: ({ value }: { value: ImageBlock }) => <BodyImage image={value} />,
      carousel: ({ value }: { value: CarouselBlock }) => <ImageCarousel images={carouselImages(value)} />,
      richTextMediaWrap: ({ value }: { value: MediaWrapItem }) => {
        // withMediaWraps only wraps an image with its file or a video with its MP4.
        const media =
          value.media._type === 'imageBlock'
            ? imageMedia(value.media as ImageBlock & { asset: { _ref: string } })
            : videoMedia(value.media as VideoItem, stegaClean(value.media.url) ?? '')
        return (
          <div key={media.src} style={{ marginTop: '1rem' }}>
            <MediaWrap align={value.align} {...media}>
              {/* Nothing to wrap: [], so MediaWrap still floats the media to its side (rich content) but adds no text box under it on a phone. */}
              {value.blocks.length > 0 ? <PortableText value={value.blocks} components={value.align === 'left' ? wrappedLeft : wrapped} /> : []}
            </MediaWrap>
          </div>
        )
      },
      stlModel: ({ value }: { value: Extract<BodyItem, { _type: 'stlModel' }> }) => {
        const src = stegaClean(value.fileUrl)
        if (!src) {
          console.error(`RichText: STL block ${value._key} has no file`)
          return null
        }
        // Not value.scale: the site's own viewer ignored it, and ModelViewer, which scales after
        // fitting the model, would blow it up past the screen. Let ModelViewer fit it.
        return <ModelViewer src={src} name={stegaClean(value.fileName) ?? undefined} />
      },
      video: ({ value }: { value: Extract<BodyItem, { _type: 'video' }> }) => <VideoBlock video={value} />,
      youtube: ({ value }: { value: Extract<BodyItem, { _type: 'youtube' }> }) => <YouTubeEmbed url={value.url} />,
      divider: () => <hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />,
      sources: ({ value }: { value: SourcesBlock }) => {
        // The Studio allows one Sources block per body; Cites point into the first.
        if (value._key !== cites.blockKey || cites.items.length === 0) return null
        return <Sources items={cites.items} id={ids.get(value._key) ?? 'sources'} />
      },
      linkList: ({ value }: { value: LinkListBlock }) => {
        const items = linkListItems(value)
        return items.length > 0 ? <LinkList items={items} label={value.label ?? undefined} /> : null
      },
      cite: ({ value }: { value: CiteItem }) => {
        const n = cites.numbers.get(stegaClean(value.source) ?? '')
        if (!n) {
          // Validation requires a source in the Sources block, but a draft can be saved without one.
          console.error(`RichText: citation ${value._key} points at no source in the Sources block`)
          return null
        }
        return <Cite n={n} backTarget={cites.firstCites.has(value._key)} />
      },
    },
  }

  // The paragraphs and headings beside a left or right image: 1rem below each and none above, so
  // the first line starts level with the top of the image.
  const besideMedia = '0 0 1rem'
  const wrapped: PortableTextComponents = {
    ...self,
    block: {
      ...blocks,
      normal: ({ children }) => <p style={{ margin: besideMedia }}>{children}</p>,
      h1: heading(1, besideMedia),
      h2: heading(2, besideMedia),
      h3: heading(3, besideMedia),
      h4: heading(4, besideMedia),
      h5: heading(5, besideMedia),
      h6: heading(6, besideMedia),
    },
    // Lists beside the media (MEDIAWRAP) get the paragraphs' 1rem below, so a paragraph after a list
    // isn't against it (outside a wrap, the paragraph's own 1rem above does that). A list nested in
    // a list item keeps none.
    list: list('0 0 1rem'),
    types: {
      ...self.types,
      // A code block beside the media (MEDIAWRAP): its long lines wrap, and it is at least
      // CODE_BESIDE_MEDIA_MIN_CHARACTERS wide (or its longest line, when shorter; in the code
      // font, plus the line numbers and padding). A box that holds its own layout (flow-root)
      // never runs under a float, so when the space beside the media is narrower than that, the
      // browser moves the block below it, full width, and the text after it follows.
      code: ({ value }: { value: CodeItem }) => {
        const code = stegaClean(value.code ?? '')
        return (
          <div
            style={{
              display: 'flow-root',
              // The code block's own 0.5em margins stay inside this box: pull it up into the 1rem
              // under the paragraph before it, and make up the rest of 1rem below, so there is 1rem
              // above and below, as outside a wrap, and a code block first in the wrap starts level
              // with the media.
              margin: '-0.5em 0 calc(1rem - 0.5em)',
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-14)',
              minWidth: `min(100%, calc(${Math.min(longestCodeLine(code), CODE_BESIDE_MEDIA_MIN_CHARACTERS)}ch + 5.5em))`,
            }}
          >
            <CodeBlock code={code} language={stegaClean(value.language) ?? undefined} wrapLongLines />
          </div>
        )
      },
      // A link list beside the media: a block's box runs under a float, so its dashed rule and a
      // row's hover background would sit under a left image and its rows would reach under a right
      // one. In its own layout box (flow-root) the whole list sits beside the media. LinkList's own
      // 1rem margins stay inside that box: the -1rem above takes back the 1rem under the paragraph
      // before it, so there is 1rem above and below, as outside a wrap, and a link list first in
      // the wrap starts level with the media.
      linkList: ({ value }: { value: LinkListBlock }) => {
        const items = linkListItems(value)
        if (items.length === 0) return null
        return (
          <div style={{ display: 'flow-root', margin: '-1rem 0 0' }}>
            <LinkList items={items} label={value.label ?? undefined} />
          </div>
        )
      },
    },
  }

  // Beside a left image, a list's bullets would sit over the image: they hang left of the text, and
  // a block's box (not its text) runs under a float. A list in its own layout box (flow-root)
  // never runs under a float, so the whole list, bullets and all, moves beside the image. It stays
  // that narrow if it runs past the bottom of the image, which a short list rarely does.
  const wrappedLeft: PortableTextComponents = { ...wrapped, list: list('0 0 1rem', 'flow-root') }

  return self
}

export function RichText({ value }: RichTextProps) {
  if (!value || value.length === 0) return null
  return (
    <div>
      <PortableText value={withMediaWraps(value)} components={components(headingIdsByKey(value), citations(value))} />
    </div>
  )
}
