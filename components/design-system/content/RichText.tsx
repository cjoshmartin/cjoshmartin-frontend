'use client'

import { useState, type ReactNode } from 'react'
import { PortableText, type PortableTextComponents } from '@portabletext/react'
import { stegaClean } from '@sanity/client/stega'

import { getHeadings } from '@/lib/portableText'
import { getYouTubeEmbedUrl } from '@/lib/youtube'
import { hasAsset, imageUrl } from '@/sanity/lib/image'
import type { PortableTextBodyValue } from '@/sanity/lib/types'
import type { BLOG_POST_QUERY_RESULT } from '@/sanity.types'

import { ModelViewer } from '../media/ModelViewer.tsx'
import { SiteImage } from '../media/SiteImage.tsx'
import { CodeBlock } from './CodeBlock.tsx'

/*
 * Post body, from app/components/PortableTextBody: paragraphs (1rem margins), headings with a "#"
 * that appears on hover, code blocks, images, dividers, videos, 16:9 embeds and 3D models.
 *
 * The export's RichText took its own list of blocks with HTML strings. This port takes the Sanity
 * body itself (Portable Text, as `portableTextItemProjection` in sanity/lib/queries.ts projects
 * it) and renders it with @portabletext/react, so it can show a real post (REP-273). Each custom
 * block uses the design system's piece: `code` → CodeBlock, `imageBlock` → SiteImage,
 * `stlModel` → ModelViewer, `video` → <video>, `youtube` → a 16:9 iframe, `divider` → <hr>.
 * Images keep a full-width layout; flowing text around left or right images (MediaWrap) needs
 * the paragraph text next to them, which is left for REP-242.
 */
/** The same body fetched with `stega: false`: its strings are plain. */
type PlainBodyValue = NonNullable<NonNullable<BLOG_POST_QUERY_RESULT>['body']>

export interface RichTextProps {
  /** A Portable Text body (blog post, project or flex page `body`), with or without stega. */
  value: PortableTextBodyValue | PlainBodyValue
}

type BodyItem = RichTextProps['value'][number]

/** Widest rendition of an inline image, the same width PortableTextBody uses. */
const INLINE_IMAGE_WIDTH = 800

function Heading({ level, id, children }: { level: 2 | 3 | 4; id?: string; children: ReactNode }) {
  const [hover, setHover] = useState(false)
  const Tag = (['h2', 'h3', 'h4'] as const)[level - 2]
  return (
    <Tag id={id} style={{ margin: '1rem 0' }}>
      <a href={'#' + id} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ color: 'inherit', textDecoration: 'none', cursor: 'pointer' }}>
        <span>{children}</span>
        <span style={{ opacity: hover ? 1 : 0, transition: 'opacity 0.3s ease-in-out' }}> #</span>
      </a>
    </Tag>
  )
}

function headingIdsByKey(value: RichTextProps['value']): Map<string, string> {
  return new Map(getHeadings(value).map((heading) => [heading.key, heading.id]))
}

function components(ids: Map<string, string>): PortableTextComponents {
  const heading = (level: 2 | 3 | 4) =>
    function RichTextHeading({ value, children }: { value: { _key?: string }; children?: ReactNode }) {
      return <Heading level={level} id={value._key ? ids.get(value._key) : undefined}>{children}</Heading>
    }
  return {
    block: {
      normal: ({ children }) => <p style={{ margin: '1rem 0' }}>{children}</p>,
      // The page's own heading is the h1, so body h1 renders as h2, as on the site.
      h1: heading(2),
      h2: heading(2),
      h3: heading(3),
      h4: heading(4),
    },
    marks: {
      link: ({ value, children }) => {
        const href = stegaClean(value?.href as string | undefined)
        if (!href) return <>{children}</>
        return value?.openInNewTab
          ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
          : <a href={href}>{children}</a>
      },
      internalLink: ({ value, children }) => {
        const target = value?.target as { _type?: string; slug?: string } | undefined
        const slug = stegaClean(target?.slug)
        const href = target?._type === 'homePage' ? '/' : target?._type === 'blogPost' && slug ? `/blog/${slug}` : target?._type === 'project' && slug ? `/projects/${slug}` : target?._type === 'flexPage' && slug ? `/flex/${slug}` : null
        return href ? <a href={href}>{children}</a> : <>{children}</>
      },
      fileLink: ({ value, children }) => {
        const href = stegaClean(value?.url as string | undefined)
        return href ? <a href={href}>{children}</a> : <>{children}</>
      },
    },
    types: {
      code: ({ value }: { value: Extract<BodyItem, { _type: 'code' }> }) => (
        <CodeBlock code={stegaClean(value.code ?? '')} language={stegaClean(value.language) ?? undefined} />
      ),
      imageBlock: ({ value }: { value: Extract<BodyItem, { _type: 'imageBlock' }> }) => {
        if (!hasAsset(value)) return null
        return (
          <div style={{ padding: 'var(--space-4)' }}>
            <SiteImage src={imageUrl(value, INLINE_IMAGE_WIDTH)} alt={stegaClean(value.alt) ?? ''} height={420} />
          </div>
        )
      },
      stlModel: ({ value }: { value: Extract<BodyItem, { _type: 'stlModel' }> }) => {
        const src = stegaClean(value.fileUrl)
        // Not value.scale: the site's own viewer ignores it, and ModelViewer, which scales after
        // fitting the model, would blow it up past the screen. Let ModelViewer fit it.
        return src ? <ModelViewer src={src} name={stegaClean(value.fileName) ?? undefined} /> : null
      },
      video: ({ value }: { value: Extract<BodyItem, { _type: 'video' }> }) => {
        const src = stegaClean(value.url)
        return src ? <video key={src} src={src} autoPlay loop muted playsInline controls preload="metadata" style={{ display: 'block', width: '100%', maxHeight: 550 }}></video> : null
      },
      youtube: ({ value }: { value: Extract<BodyItem, { _type: 'youtube' }> }) => {
        const src = value.url ? getYouTubeEmbedUrl(stegaClean(value.url)) : null
        return src ? <iframe src={src} title="Embedded video" style={{ width: '100%', aspectRatio: '16 / 9', border: 0 }}></iframe> : null
      },
      divider: () => <hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />,
    },
  }
}

export function RichText({ value }: RichTextProps) {
  return (
    <div>
      <PortableText value={value} components={components(headingIdsByKey(value))} />
    </div>
  )
}
