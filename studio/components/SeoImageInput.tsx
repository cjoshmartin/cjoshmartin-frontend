import {createImageUrlBuilder} from '@sanity/image-url'
import {Box, Card, Flex, Text} from '@sanity/ui'
import {useEffect, useMemo, useState} from 'react'
import {type InputProps, useClient, useFormValue} from 'sanity'

import {API_VERSION} from '../lib/constants'
import {
  type ImageFieldValue,
  type SeoPreviewSource,
  shareImageFallback,
} from '../lib/seo-defaults'
import {ImagePrivacyInput} from './ImagePrivacyInput'
import {useSiteSeo, useStaticPage} from './useSiteSettings'

/**
 * The home page's author's photo, which the home page shares when its SEO image is empty. Like
 * the site (and the SEO preview), it reads the published author.
 */
function useAuthorImage(authorRef: string | undefined): ImageFieldValue | undefined {
  const client = useClient({apiVersion: API_VERSION})
  const [image, setImage] = useState<ImageFieldValue>()
  useEffect(() => {
    setImage(undefined)
    if (!authorRef) return
    let cancelled = false
    client
      .fetch<ImageFieldValue | null>(
        '*[_id == $id][0].image',
        {id: authorRef},
        {tag: 'seo-image.author', perspective: 'published'},
      )
      .then((result) => {
        if (!cancelled) setImage(result ?? undefined)
      })
      .catch((error: unknown) => console.error('SEO image author photo', error))
    return () => {
      cancelled = true
    }
  }, [authorRef, client])
  return image
}

/**
 * Input of the SEO image: the image input with its privacy status (ImagePrivacyInput, which a
 * field's own input replaces, so it is rendered here) and, while it is empty, the image the page shares
 * instead and the field it is set in ("Now using: Media › Preview image").
 */
export function SeoImageInput(props: InputProps) {
  const document = useFormValue([]) as
    | (SeoPreviewSource & {author?: {_ref?: string}})
    | undefined
  const staticPage = useStaticPage(props.path)
  const site = useSiteSeo()
  const authorImage = useAuthorImage(
    document?._type === 'homePage' ? document.author?._ref : undefined,
  )
  const client = useClient({apiVersion: API_VERSION})
  const fallback = shareImageFallback(
    document,
    {authorImage, defaultImage: site.defaultImage, staticPage},
    props.value as ImageFieldValue | undefined,
  )
  const thumbnail = useMemo(() => {
    if (!fallback?.image) return undefined
    const {projectId, dataset} = client.config()
    return createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
      .image(fallback.image)
      .width(96)
      .height(50)
      .fit('crop')
      .url()
  }, [client, fallback?.image])

  return (
    <>
      <ImagePrivacyInput {...props} />
      {fallback && (
        <Card marginTop={2} padding={2} border>
          <Flex align="center" gap={3}>
            {thumbnail && (
              <Box flex="none">
                <img src={thumbnail} alt="" width={48} height={25} style={{display: 'block'}} />
              </Box>
            )}
            <Text size={1}>
              <span style={{color: 'var(--card-muted-fg-color)'}}>Now using: </span>
              {fallback.label}
            </Text>
          </Flex>
        </Card>
      )}
    </>
  )
}
