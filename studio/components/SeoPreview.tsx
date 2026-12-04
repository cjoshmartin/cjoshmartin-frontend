import {CheckmarkCircleIcon} from '@sanity/icons/CheckmarkCircle'
import {CopyIcon} from '@sanity/icons/Copy'
import {LaunchIcon} from '@sanity/icons/Launch'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Button, Card, Flex, Stack, Tab, TabList, TabPanel, Text} from '@sanity/ui'
import {type CSSProperties, type ReactNode, useEffect, useMemo, useState} from 'react'
import {type ObjectInputProps, useClient, useFormValue} from 'sanity'

import {API_VERSION} from '../lib/constants'
import {
  type ImageFieldValue,
  isSeoDocumentType,
  metaTagsHtml,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  SITE_NAME,
  seoChecks,
  type SeoPreview as SeoPreviewValue,
  seoPreview,
  type SeoPreviewSource,
} from '../lib/seo-defaults'

/**
 * Input of the `seo` object: its fields, then a preview of what the page shows search engines and
 * link previews, like metatags.io. It follows the document as it is edited, so changing the title,
 * intro, slug or an image updates it at once, and it uses the site's defaults while the SEO fields
 * are empty.
 */
export function SeoInput(props: ObjectInputProps) {
  return (
    <Stack gap={5}>
      {props.renderDefault(props)}
      <SeoPreviewPanel />
    </Stack>
  )
}

/** The author's photo, which the home page shares when it has no SEO image. */
function useAuthorImage(authorRef: string | undefined): ImageFieldValue | undefined {
  const client = useClient({apiVersion: API_VERSION})
  const [image, setImage] = useState<ImageFieldValue | undefined>()
  useEffect(() => {
    setImage(undefined)
    if (!authorRef) return
    let cancelled = false
    client
      .fetch<ImageFieldValue | null>(
        '*[_id == $id][0].image',
        {id: authorRef},
        {tag: 'seo-preview.author-image'},
      )
      .then((result) => {
        if (!cancelled) setImage(result ?? undefined)
      })
      .catch((error: unknown) => console.error('SEO preview author image', error))
    return () => {
      cancelled = true
    }
  }, [authorRef, client])
  return image
}

const PLATFORMS = ['Google', 'X', 'Facebook', 'LinkedIn', 'Pinterest', 'Slack', 'Tags'] as const
type Platform = (typeof PLATFORMS)[number]

function SeoPreviewPanel() {
  const document = useFormValue([]) as (SeoPreviewSource & {author?: {_ref?: string}}) | undefined
  const client = useClient({apiVersion: API_VERSION})
  const type = document?._type
  const authorImage = useAuthorImage(type === 'homePage' ? document?.author?._ref : undefined)
  const [platform, setPlatform] = useState<Platform>('Google')

  const builder = useMemo(() => {
    const {projectId, dataset} = client.config()
    return createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
  }, [client])

  if (!document || !isSeoDocumentType(type)) return null
  const preview = seoPreview(
    {...document, _type: type},
    {
      authorImage,
      imageUrl: (image) =>
        builder
          .image(image)
          .width(OG_IMAGE_WIDTH)
          .height(OG_IMAGE_HEIGHT)
          .fit('crop')
          .format('jpg')
          .url(),
    },
  )

  return (
    <Card border radius={2} padding={4}>
      <Stack gap={4}>
        <Stack gap={2}>
          <Text size={1} weight="semibold">
            Preview
          </Text>
          <Text size={1} muted>
            What this page shows in search results and link previews, from the values in this form
            (saved or not). Empty SEO fields use the defaults shown in grey above.
          </Text>
        </Stack>
        <Checks preview={preview} />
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
          <PlatformPreview platform={platform} preview={preview} />
        </TabPanel>
        <Debuggers url={preview.url} />
      </Stack>
    </Card>
  )
}

function Checks({preview}: {preview: SeoPreviewValue}) {
  return (
    <Stack gap={2}>
      {seoChecks(preview).map((check) => (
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

function PlatformPreview({platform, preview}: {platform: Platform; preview: SeoPreviewValue}) {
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
  return (
    <img
      src={preview.image.url}
      alt={preview.image.alt ?? preview.shareTitle}
      style={{
        display: 'block',
        width: '100%',
        aspectRatio: '1.91 / 1',
        objectFit: 'cover',
        ...style,
      }}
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
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: '#f1f3f4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              color: '#4d5156',
            }}
          >
            {SITE_NAME.charAt(0)}
          </div>
          <div style={{lineHeight: 1.3}}>
            <div style={{fontSize: 14, color: '#202124'}}>{SITE_NAME}</div>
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

function PinterestPreview({preview}: {preview: SeoPreviewValue}) {
  return (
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
  )
}

function SlackPreview({preview}: {preview: SeoPreviewValue}) {
  return (
    <Surface>
      <div style={{fontFamily: SANS, borderLeft: '4px solid #dddddd', paddingLeft: 12}}>
        <div style={{fontSize: 14, fontWeight: 700, color: '#1d1c1d'}}>{SITE_NAME}</div>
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
