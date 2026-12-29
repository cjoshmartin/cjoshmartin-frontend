import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Card, Flex, Label, Text} from '@sanity/ui'
import {useMemo, type CSSProperties, type ReactNode} from 'react'
import {useClient, type BlockProps, type PreviewProps} from 'sanity'

import {IMAGE_LAYOUT_OPTIONS} from '../schemaTypes/constants'
import {cropRect} from '../lib/seo-defaults'

/*
 * An image block in a rich text field (the body), sized and placed as the site shows it, so the
 * editor shows each image's layout at a glance (MEDIAWRAP follow-up). Sanity's own preview
 * stretched every image to the editor's full width: a phone screenshot came out about 2900px tall,
 * and only a "Layout: Left" line told the layouts apart.
 *
 * Left and right images sit against that side of the editor, at the width they get beside the text
 * on the site; full-width ones are centered, as wide as on the site. The text after a left or right
 * image doesn't wrap around it here: each block in the editor is its own row.
 *
 * The sizes are the site's (components/design-system/content/mediaHeight.ts and MediaWrap.tsx);
 * test/image-block-preview.test.ts checks they still match.
 */

/** Left or right media's share of the column, as MediaWrap's default `mediaWidth`. */
export const SIDE_MEDIA_SHARE = 0.42
/** The tallest a landscape left or right image gets, px (SIDE_MEDIA_MAX_HEIGHT on the site). */
export const SIDE_MEDIA_MAX_HEIGHT = 400
/** The tallest a full-width landscape image gets, px (FULL_MEDIA_MAX_HEIGHT on the site). */
export const FULL_MEDIA_MAX_HEIGHT = 550
/** Portrait media's width, px (PORTRAIT_MEDIA_WIDTH on the site). */
export const PORTRAIT_MEDIA_WIDTH = 300
/** The tallest portrait media gets, px (PORTRAIT_MEDIA_MAX_HEIGHT on the site). */
export const PORTRAIT_MEDIA_MAX_HEIGHT = 700
/** The width of the site's body image rendition, px (INLINE_IMAGE_WIDTH in RichText.tsx): a full-width image is never wider. */
export const INLINE_IMAGE_WIDTH = 800
/** The gap between left or right media and its text on the site, px: the space kept on the other side here. */
export const SIDE_GAP = 24

export type Layout = 'left' | 'right' | 'fullwidth'

interface ImageCrop {
  top?: number
  bottom?: number
  left?: number
  right?: number
}

/** The image block's fields the preview uses (schemaTypes/objects/image-block.ts). */
export interface ImageBlockValue {
  asset?: {_ref?: string}
  crop?: ImageCrop
  hotspot?: {x?: number; y?: number; width?: number; height?: number}
  alt?: string
  caption?: string
  layout?: string
}

/** Width of portrait media, px: PORTRAIT_MEDIA_WIDTH, narrower if that would pass PORTRAIT_MEDIA_MAX_HEIGHT. */
function portraitWidth(aspect: number): number {
  return Math.min(PORTRAIT_MEDIA_WIDTH, Math.round(PORTRAIT_MEDIA_MAX_HEIGHT / aspect))
}

/**
 * The image's CSS width in the editor, as on the site: left or right at 42% of the column but no
 * wider than PORTRAIT_MEDIA_WIDTH (portrait) or than makes it SIDE_MEDIA_MAX_HEIGHT tall
 * (landscape); full width at most its 800px rendition, PORTRAIT_MEDIA_WIDTH (portrait) or
 * FULL_MEDIA_MAX_HEIGHT tall (landscape).
 */
export function previewImageWidth(layout: Layout, size: {width: number; height: number}): string {
  const aspect = size.height / size.width
  const portrait = aspect > 1
  if (layout === 'fullwidth') {
    const cap = portrait ? portraitWidth(aspect) : Math.round(FULL_MEDIA_MAX_HEIGHT / aspect)
    return `min(100%, ${Math.min(INLINE_IMAGE_WIDTH, size.width, cap)}px)`
  }
  const cap = portrait ? portraitWidth(aspect) : Math.round(SIDE_MEDIA_MAX_HEIGHT / aspect)
  return `min(${SIDE_MEDIA_SHARE * 100}%, ${cap}px)`
}

/** Sanity's block menu, given as an element or as a component that takes the preview layout. */
export function renderActions(actions: PreviewProps['actions']): ReactNode {
  if (typeof actions === 'function') {
    const Actions = actions
    return <Actions layout="block" />
  }
  return actions as ReactNode
}

/** Where each layout puts the image in the editor's width. */
export const JUSTIFY: Record<Layout, CSSProperties['justifyContent']> = {left: 'flex-start', right: 'flex-end', fullwidth: 'center'}

export function layoutOf(value: string | undefined): Layout {
  return value === 'left' || value === 'right' ? value : 'fullwidth'
}

/** Builds an image's URL at a width (the Studio's project and dataset; a stub in tests). */
export type ImageUrl = (image: {asset: {_ref: string}; crop?: ImageCrop; hotspot?: ImageBlockValue['hotspot']}, width: number) => string

/**
 * The image block in the body editor: Sanity's own block (its menu, double-click to edit, its
 * warnings) with ImageBlockCard as the preview inside it. A block component, not a preview
 * component, because a preview only gets the values its `select` resolves, and resolving the
 * image's asset reference there came back empty; the block gets the block's value itself.
 */
export function ImageBlockEditorBlock(props: BlockProps) {
  const client = useClient({apiVersion: '2024-01-01'})
  const imageUrl = useMemo<ImageUrl>(() => {
    const {projectId, dataset} = client.config()
    const builder = createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
    return (image, width) => builder.image(image).width(width).fit('max').auto('format').url()
  }, [client])
  const value = props.value as ImageBlockValue
  return props.renderDefault({
    ...props,
    renderPreview: (previewProps) => (
      <ImageBlockCard
        value={value}
        previewLayout={previewProps.layout}
        actions={previewProps.actions}
        buildImageUrl={imageUrl}
        fallback={() => props.renderPreview(previewProps)}
      />
    ),
  })
}

/**
 * The image, placed and sized as on the site, its alt text, layout and Sanity's block menu above
 * it and its caption under it. Sanity's own preview (`fallback`) for an inline image or a block without its file.
 */
export function ImageBlockCard({
  value,
  previewLayout,
  actions,
  buildImageUrl,
  fallback,
}: {
  value: ImageBlockValue
  previewLayout?: string
  /** Sanity's block menu (edit, remove, …), shown at the top right as in its own preview. */
  actions?: PreviewProps['actions']
  buildImageUrl: ImageUrl
  fallback: () => ReactNode
}) {
  const {crop, hotspot, alt, caption} = value
  const assetRef = value.asset?._ref
  const size = assetRef ? cropRect({asset: {_ref: assetRef}, crop}) : undefined
  if (previewLayout === 'inline' || !assetRef || !size) return <>{fallback()}</>

  const layout = layoutOf(value.layout)
  const layoutTitle = IMAGE_LAYOUT_OPTIONS.find((option) => option.value === layout)?.title
  const src = buildImageUrl({asset: {_ref: assetRef}, crop, hotspot}, Math.min(INLINE_IMAGE_WIDTH, size.width))
  const figure: CSSProperties = {
    margin: 0,
    width: previewImageWidth(layout, size),
    ...(layout === 'left' ? {marginRight: SIDE_GAP} : layout === 'right' ? {marginLeft: SIDE_GAP} : {}),
  }

  return (
    <Card padding={3} data-testid="image-block-preview" data-layout={layout}>
      <Flex align="center" gap={2} paddingBottom={2}>
        <Box flex={1}>
          <Text size={1} muted textOverflow="ellipsis">
            {alt || 'No alt text'}
          </Text>
        </Box>
        <Label muted>{layoutTitle}</Label>
        {renderActions(actions)}
      </Flex>
      <div style={{display: 'flex', justifyContent: JUSTIFY[layout]}}>
        <figure style={figure}>
          <img
            src={src}
            alt={alt ?? ''}
            style={{display: 'block', width: '100%', height: 'auto', aspectRatio: `${size.width} / ${size.height}`}}
          />
          {caption ? (
            <Box paddingTop={2}>
              <Text size={1} muted>
                {caption}
              </Text>
            </Box>
          ) : null}
        </figure>
      </div>
    </Card>
  )
}
