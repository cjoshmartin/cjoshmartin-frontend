import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Card, Flex, Label, Text} from '@sanity/ui'
import {useEffect, useMemo, useState, type ComponentType, type CSSProperties, type ReactNode} from 'react'
import {useClient, type BlockProps, type PreviewProps} from 'sanity'

import {POSTER_FIELD, type PosterValue} from '../functions/video-poster/trigger'
import {SETTINGS_VERSION} from '../functions/video-to-mp4/settings'
import {API_VERSION} from '../lib/constants'
import {cropRect} from '../lib/seo-defaults'
import {IMAGE_LAYOUT_OPTIONS} from '../schemaTypes/constants'
import {videoConversionLabel, videoConversionState, type VideoValue} from '../schemaTypes/shared/video-conversion'
import {
  INLINE_IMAGE_WIDTH,
  JUSTIFY,
  layoutOf,
  previewImageWidth,
  renderActions,
  SIDE_GAP,
  type ImageUrl,
} from './ImageBlockPreview'
import {studioIcon} from './StudioIcon'

/*
 * Video thumbnails in the Studio (VIDEOTHUMBS, docs/video-thumbnails-spec.md). The video-poster
 * Function saves a poster (a still frame, JPEG) for every converted MP4 on the MP4's asset
 * document (`videoPoster`). A video block whose MP4 is ready shows it:
 * - in the body editor, placed and sized as on the site like an image block (VideoBlockCard), with
 *   a play mark, its status and its caption;
 * - in lists and carousels, as the preview's media (videoPreviewMedia);
 * - in the "Converted videos" picker (ConvertedVideoSource.tsx).
 * A video still converting, or an MP4 whose poster isn't made yet, shows Sanity's own preview with
 * the play icon; the block updates when the poster arrives.
 */

const PlayIcon = studioIcon('player-play')

/** A poster that is ready to show: its image reference and size. */
export interface ReadyPoster {
  ref: string
  width: number
  height: number
}

/** The poster to show from an MP4 asset's `videoPoster`, or null while there is none. */
export function readyPoster(poster: PosterValue | null | undefined): ReadyPoster | null {
  const ref = poster?.status === 'ready' ? poster.asset?._ref : undefined
  if (!ref) return null
  const size =
    poster?.width && poster.height ? {width: poster.width, height: poster.height} : cropRect({asset: {_ref: ref}})
  return size ? {ref, width: size.width, height: size.height} : null
}

/**
 * The preview `media` of a video block: its poster as an image when it has one (the `select`
 * follows `file.asset` to the MP4's asset document), else the play icon.
 */
export function videoPreviewMedia(poster: PosterValue | null | undefined) {
  const ready = readyPoster(poster)
  return ready ? {_type: 'image', asset: {_type: 'reference', _ref: ready.ref}} : PlayIcon
}

/** The GROQ query for an MP4 asset's poster. */
export const POSTER_QUERY = `*[_id == $id][0].${POSTER_FIELD}`

/**
 * The poster of an MP4 asset, kept up to date while the component is mounted (the Function writes
 * it a few seconds after the conversion). undefined while loading or without an id, null without
 * one.
 */
export function useVideoPoster(mp4AssetId: string | undefined): PosterValue | null | undefined {
  const client = useClient({apiVersion: API_VERSION})
  const [poster, setPoster] = useState<PosterValue | null | undefined>(undefined)
  useEffect(() => {
    setPoster(undefined)
    if (!mp4AssetId) return
    let alive = true
    client
      .fetch<PosterValue | null>(POSTER_QUERY, {id: mp4AssetId}, {tag: 'video-poster'})
      .then((value) => alive && setPoster(value ?? null))
      .catch(() => alive && setPoster(null))
    const subscription = client
      .listen<Record<string, unknown>>(`*[_id == $id]`, {id: mp4AssetId}, {includeResult: true, visibility: 'query'})
      .subscribe({
        next: (event) => {
          if (alive && event.type === 'mutation') setPoster((event.result?.[POSTER_FIELD] as PosterValue | undefined) ?? null)
        },
        error: () => undefined,
      })
    return () => {
      alive = false
      subscription.unsubscribe()
    }
  }, [client, mp4AssetId])
  return poster
}

/** Image URLs for the Studio's project and dataset, at most `width` wide. */
function useImageUrl(): ImageUrl {
  const client = useClient({apiVersion: API_VERSION})
  return useMemo<ImageUrl>(() => {
    const {projectId, dataset} = client.config()
    const builder = createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
    return (image, width) => builder.image(image).width(width).fit('max').auto('format').url()
  }, [client])
}

/** A video block's fields the editor preview uses (schemaTypes/objects/video.ts). */
export interface VideoBlockValue extends VideoValue {
  caption?: string
  layout?: string
}

/**
 * The video block in the body editor: Sanity's own block (its menu, double-click to edit, its
 * warnings) with VideoBlockCard as the preview inside it, like ImageBlockEditorBlock.
 */
export function VideoBlockEditorBlock(props: BlockProps) {
  const imageUrl = useImageUrl()
  const value = props.value as VideoBlockValue
  const fileId = value.file?.asset?._ref
  const ready = videoConversionState(fileId, value.conversion, SETTINGS_VERSION).kind === 'ready'
  const poster = useVideoPoster(ready ? fileId : undefined)
  return props.renderDefault({
    ...props,
    renderPreview: (previewProps) => (
      <VideoBlockCard
        value={value}
        poster={poster}
        previewLayout={previewProps.layout}
        actions={previewProps.actions}
        buildImageUrl={imageUrl}
        fallback={() => props.renderPreview(previewProps)}
      />
    ),
  })
}

/**
 * The video's poster, placed and sized as the site shows the video, with a play mark, its status
 * and layout above it and its caption under it. Sanity's own preview (`fallback`) inline, while
 * the video converts, or until the poster is made.
 */
export function VideoBlockCard({
  value,
  poster,
  previewLayout,
  actions,
  buildImageUrl,
  fallback,
}: {
  value: VideoBlockValue
  poster: PosterValue | null | undefined
  previewLayout?: string
  actions?: PreviewProps['actions']
  buildImageUrl: ImageUrl
  fallback: () => ReactNode
}) {
  const state = videoConversionState(value.file?.asset?._ref, value.conversion, SETTINGS_VERSION)
  const ready = state.kind === 'ready' ? readyPoster(poster) : null
  if (previewLayout === 'inline' || !ready) return <>{fallback()}</>

  const layout = layoutOf(value.layout)
  const layoutTitle = IMAGE_LAYOUT_OPTIONS.find((option) => option.value === layout)?.title
  const src = buildImageUrl({asset: {_ref: ready.ref}}, Math.min(INLINE_IMAGE_WIDTH, ready.width))
  const figure: CSSProperties = {
    margin: 0,
    width: previewImageWidth(layout, ready),
    ...(layout === 'left' ? {marginRight: SIDE_GAP} : layout === 'right' ? {marginLeft: SIDE_GAP} : {}),
  }
  const badge: CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    padding: 10,
    fontSize: 28,
    color: '#fff',
    background: 'rgba(0, 0, 0, 0.6)',
    pointerEvents: 'none',
  }

  return (
    <Card padding={3} data-testid="video-block-preview" data-layout={layout}>
      <Flex align="center" gap={2} paddingBottom={2}>
        <Box flex={1}>
          <Text size={1} muted textOverflow="ellipsis">
            Video: {videoConversionLabel(state)}
          </Text>
        </Box>
        <Label muted>{layoutTitle}</Label>
        {renderActions(actions)}
      </Flex>
      <div style={{display: 'flex', justifyContent: JUSTIFY[layout]}}>
        <figure style={figure}>
          <div style={{position: 'relative'}}>
            <img
              src={src}
              alt={value.caption ? `Video: ${value.caption}` : 'Video'}
              style={{display: 'block', width: '100%', height: 'auto', aspectRatio: `${ready.width} / ${ready.height}`}}
            />
            <span style={badge}>
              <PlayIcon />
            </span>
          </div>
          {value.caption ? (
            <Box paddingTop={2}>
              <Text size={1} muted>
                {value.caption}
              </Text>
            </Box>
          ) : null}
        </figure>
      </div>
    </Card>
  )
}

/** A carousel item as the carousel's preview selects it (schemaTypes/objects/carousel.ts). */
export interface CarouselPreviewItem extends VideoValue {
  _type?: string
  asset?: unknown
}

/**
 * The MP4 asset of the video whose poster a carousel's preview shows: the first converted video,
 * only when no item is an image (an image stays the carousel's thumbnail, as before).
 */
export function carouselPosterVideoId(items: CarouselPreviewItem[]): string | undefined {
  if (items.some((item) => item.asset)) return undefined
  const video = items.find(
    (item) => videoConversionState(item.file?.asset?._ref, item.conversion, SETTINGS_VERSION).kind === 'ready',
  )
  return video?.file?.asset?._ref
}

/** Sanity's preview media size (it renders a component given as `media` with these props). */
interface MediaProps {
  dimensions?: {width?: number; height?: number}
}

/**
 * A video's poster, cropped to the preview's media box, or `fallback` until it has one. The
 * poster lives on the MP4's asset document, which a carousel's `select` can't follow (see
 * carousel.ts), so it loads here.
 */
export function PosterMedia({
  poster,
  dimensions,
  buildImageUrl,
  fallback: Fallback,
}: MediaProps & {poster: PosterValue | null | undefined; buildImageUrl: ImageUrl; fallback: ComponentType}) {
  const ready = readyPoster(poster)
  if (!ready) return <Fallback />
  const width = dimensions?.width ?? 33
  const height = dimensions?.height ?? 33
  const src = buildImageUrl({asset: {_ref: ready.ref}}, width * 2)
  return (
    <img
      src={src}
      alt=""
      style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover', maxWidth: width, maxHeight: height}}
    />
  )
}

const posterMediaById = new Map<string, ComponentType<MediaProps>>()

/**
 * The preview `media` for a carousel whose thumbnail is a video: a component that shows the MP4's
 * poster, the carousel icon until there is one. One component per MP4, so a re-prepared preview
 * keeps it mounted instead of loading the poster again.
 */
export function carouselPosterMedia(mp4AssetId: string, fallback: ComponentType): ComponentType<MediaProps> {
  const cached = posterMediaById.get(mp4AssetId)
  if (cached) return cached
  function CarouselPosterMedia({dimensions}: MediaProps) {
    const imageUrl = useImageUrl()
    const poster = useVideoPoster(mp4AssetId)
    return <PosterMedia poster={poster} dimensions={dimensions} buildImageUrl={imageUrl} fallback={fallback} />
  }
  posterMediaById.set(mp4AssetId, CarouselPosterMedia)
  return CarouselPosterMedia
}
