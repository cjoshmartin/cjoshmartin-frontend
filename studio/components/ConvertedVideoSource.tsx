import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Card, Dialog, Flex, Spinner, Stack, Text, TextInput} from '@sanity/ui'
import {useEffect, useId, useMemo, useState} from 'react'
import {useClient, type AssetSource, type AssetSourceComponentProps} from 'sanity'

import {POSTER_FIELD, type PosterValue} from '../functions/video-poster/trigger'
import {
  CONVERTED_ASSET_SETTINGS_FIELD,
  CONVERTED_ASSET_SOURCE_NAME,
  OUTPUT_MIME_TYPE,
  SETTINGS_VERSION,
} from '../functions/video-to-mp4/settings'
import {API_VERSION} from '../lib/constants'
import {VIDEO_FILE_ACCEPT} from '../schemaTypes/constants'
import {studioIcon} from './StudioIcon'
import {readyPoster} from './VideoPoster'

/*
 * "Converted videos" (VIDEOTHUMBS, docs/video-thumbnails-spec.md): the picker a video block's file
 * field offers instead of Sanity's file browser. It lists only the MP4s the video-to-mp4 Function
 * made with the current settings, newest first, each with its poster, its file name and where it
 * is used, so an editor can find a video by sight. Picking one puts that MP4 in the block; the
 * converter sees an MP4 it already made and marks the block ready without converting again.
 * Original uploads, older conversions and other files aren't listed. It replaces only the "Select"
 * screen of Sanity's own file source for video fields (withConvertedVideoPicker), so uploading a
 * new video works as before.
 */

const VideoIcon = studioIcon('player-play')

/** One converted MP4 in the picker. */
export interface ConvertedVideo {
  _id: string
  originalFilename?: string
  size?: number
  _createdAt?: string
  poster?: PosterValue | null
  /** Titles of the documents that use it (drafts and published, so possibly repeated). */
  usedIn?: (string | null)[]
}

/** Every MP4 the converter made with the current settings, newest first. Params: $source, $mimeType, $settings. */
export const CONVERTED_VIDEOS_QUERY = `*[
  _type == "sanity.fileAsset"
  && source.name == $source
  && mimeType == $mimeType
  && ${CONVERTED_ASSET_SETTINGS_FIELD} == $settings
] | order(_createdAt desc) {
  _id,
  originalFilename,
  size,
  _createdAt,
  "poster": ${POSTER_FIELD},
  "usedIn": *[references(^._id)].title
}`

export const CONVERTED_VIDEOS_PARAMS = {
  source: CONVERTED_ASSET_SOURCE_NAME,
  mimeType: OUTPUT_MIME_TYPE,
  settings: SETTINGS_VERSION,
} as const

/** The distinct titles of the documents that use the video, in order. */
export function usedInTitles(video: ConvertedVideo): string[] {
  return [...new Set((video.usedIn ?? []).filter((title): title is string => Boolean(title?.trim())))]
}

/** Whether the video matches the search: its file name or a title of a document that uses it. */
export function matchesSearch(video: ConvertedVideo, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = [video.originalFilename ?? '', ...usedInTitles(video)].join(' ').toLowerCase()
  return words.every((word) => text.includes(word))
}

/** The file size: "9.2 MB", or "42 KB" under a megabyte. */
export function fileSize(bytes: number | undefined): string {
  if (!bytes) return ''
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`
}

export function ConvertedVideoPicker(props: AssetSourceComponentProps) {
  const {onClose, onSelect, selectedAssets, dialogHeaderTitle} = props
  const client = useClient({apiVersion: API_VERSION})
  const dialogId = useId()
  const [videos, setVideos] = useState<ConvertedVideo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const imageUrl = useMemo(() => {
    const {projectId, dataset} = client.config()
    const builder = createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
    return (ref: string) => builder.image(ref).width(480).height(480).fit('max').auto('format').url()
  }, [client])

  useEffect(() => {
    let alive = true
    client
      .fetch<ConvertedVideo[]>(CONVERTED_VIDEOS_QUERY, CONVERTED_VIDEOS_PARAMS, {tag: 'converted-videos'})
      .then((result) => alive && setVideos(result))
      .catch((caught: Error) => alive && setError(caught.message))
    return () => {
      alive = false
    }
  }, [client])

  const selectedId = selectedAssets?.[0]?._id
  const shown = (videos ?? []).filter((video) => matchesSearch(video, search))

  return (
    <Dialog
      id={dialogId}
      header={dialogHeaderTitle ?? 'Converted videos'}
      onClose={onClose}
      width={4}
      __unstable_autoFocus={false}
    >
      <Stack gap={4} padding={4}>
        <Text size={1} muted>
          Videos already converted to MP4. Picking one reuses it without converting it again.
        </Text>
        <TextInput
          placeholder="Search by file name or the page that uses it"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          aria-label="Search converted videos"
        />
        {error ? (
          <Card tone="critical" padding={3} radius={2}>
            <Text size={1}>The videos could not be loaded: {error}</Text>
          </Card>
        ) : videos === null ? (
          <Flex justify="center" padding={4}>
            <Spinner muted />
          </Flex>
        ) : shown.length === 0 ? (
          <Text size={1} muted>
            {videos.length === 0 ? 'No converted videos yet. Upload one instead.' : 'No video matches the search.'}
          </Text>
        ) : (
          <div
            data-testid="converted-videos"
            style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12}}
          >
            {shown.map((video) => {
              const poster = readyPoster(video.poster)
              const titles = usedInTitles(video)
              const selected = video._id === selectedId
              return (
                <Card
                  key={video._id}
                  as="button"
                  type="button"
                  padding={2}
                  radius={2}
                  border
                  tone={selected ? 'primary' : 'default'}
                  selected={selected}
                  data-asset-id={video._id}
                  onClick={() => onSelect([{kind: 'assetDocumentId', value: video._id}])}
                  style={{cursor: 'pointer', textAlign: 'left'}}
                >
                  <Stack gap={2}>
                    <Flex
                      align="center"
                      justify="center"
                      style={{aspectRatio: '1 / 1', background: 'var(--card-code-bg-color, #111)', overflow: 'hidden'}}
                    >
                      {poster ? (
                        <img
                          src={imageUrl(poster.ref)}
                          alt=""
                          loading="lazy"
                          style={{display: 'block', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain'}}
                        />
                      ) : (
                        <Text size={4} muted>
                          <VideoIcon />
                        </Text>
                      )}
                    </Flex>
                    <Text size={1} weight="medium" textOverflow="ellipsis">
                      {video.originalFilename ?? video._id}
                    </Text>
                    <Text size={0} muted textOverflow="ellipsis">
                      {[fileSize(video.size), titles.length ? `Used in ${titles.join(', ')}` : 'Not used yet']
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </Stack>
                </Card>
              )
            })}
          </div>
        )}
        <Box />
      </Stack>
    </Dialog>
  )
}

/** The name of Sanity's own file source ("Uploaded files"), which also does the uploads. */
export const DEFAULT_FILE_SOURCE_NAME = 'sanity-default'

/** Whether the source was opened to select a file for a video block's file field. */
export function opensConvertedVideoPicker(props: Pick<AssetSourceComponentProps, 'accept' | 'action' | 'assetType'>): boolean {
  return props.assetType !== 'image' && props.accept === VIDEO_FILE_ACCEPT && (props.action ?? 'select') === 'select'
}

/**
 * The Studio's file sources with Sanity's own one opening the "Converted videos" picker when it
 * selects a file for a video block (form.file.assetSources in sanity.config.ts). The source itself
 * stays, with its uploader, so "Upload" works as before; other file fields and the other actions
 * get Sanity's own screen.
 */
export function withConvertedVideoPicker(sources: AssetSource[]): AssetSource[] {
  return sources.map((source) => {
    if (source.name !== DEFAULT_FILE_SOURCE_NAME) return source
    const Default = source.component
    function DefaultOrConvertedVideos(props: AssetSourceComponentProps) {
      return opensConvertedVideoPicker(props) ? <ConvertedVideoPicker {...props} /> : <Default {...props} />
    }
    return {...source, component: DefaultOrConvertedVideos}
  })
}
