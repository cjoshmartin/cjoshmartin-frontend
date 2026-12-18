// The site sets the card in IBM Plex Mono (next/font in app/layout.tsx); the Studio bundles the
// same font so the preview matches. The card uses the regular and bold weights.
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/700.css'

import {createImageUrlBuilder} from '@sanity/image-url'
import {Stack, Text} from '@sanity/ui'
import {type ReactNode, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {type ImageValue, type InputProps, useClient, useFormValue} from 'sanity'

import TestimonialCard from '../../app/components/Testimonial/TestimonialCard'
import {API_VERSION} from '../lib/constants'
import {testimonialCardData, type TestimonialFormValue} from '../lib/testimonial-card'
import {ImagePrivacyInput} from './ImagePrivacyInput'
import styles from './TestimonialImageInput.module.css'

/** The card's width on the home page on a desktop screen: the 1200px column less 1rem padding on each side. */
const CARD_WIDTH = 1168

/** The line under the card (from the design). */
export const CARD_CAPTION =
  'The home page card, desktop layout scaled to the form. Updates as you type; hover the portrait to see the photo.'

/** Width of the photo revealed on hover: the portrait is 208px wide, doubled for high-density screens. */
const PHOTO_WIDTH = 416

/**
 * Lays its child out `width` pixels wide and scales it down to the width of the column (never up),
 * keeping the space it takes in step with its scaled height.
 */
function ScaledToWidth({width, children}: {width: number; children: ReactNode}) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{scale: number; height?: number}>({scale: 1})

  useLayoutEffect(() => {
    const outerElement = outer.current
    const innerElement = inner.current
    if (!outerElement || !innerElement) return undefined
    const measure = () => {
      const scale = Math.min(1, outerElement.clientWidth / width)
      setSize({scale, height: innerElement.offsetHeight * scale})
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(outerElement)
    observer.observe(innerElement)
    return () => observer.disconnect()
  }, [width])

  return (
    <div ref={outer} className={styles.scaled} style={{height: size.height}}>
      <div
        ref={inner}
        className={styles.scaledContent}
        style={{width, transform: `scale(${size.scale})`}}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Input of a testimonial's photo field: the usual image input with its privacy status
 * (ImagePrivacyInput), and under it the home page card for the testimonial as the form holds it,
 * unpublished edits included. The card is the site's own component, laid out as on a desktop
 * screen and scaled down to the form column. It follows the form, so when the
 * testimonial-ascii-art Function writes new art for a new photo, the card shows it.
 */
export function TestimonialImageInput(props: InputProps) {
  const testimonial = useFormValue([]) as TestimonialFormValue | undefined
  const image = props.value as ImageValue | undefined
  const client = useClient({apiVersion: API_VERSION})

  const photoUrl = useMemo(() => {
    if (!image?.asset?._ref) return undefined
    const {projectId, dataset} = client.config()
    return createImageUrlBuilder({projectId: projectId ?? '', dataset: dataset ?? ''})
      .image(image)
      .width(PHOTO_WIDTH)
      .fit('max')
      .url()
  }, [client, image])

  return (
    <>
      <ImagePrivacyInput {...props} />
      <Stack marginTop={3} gap={2}>
        <div className={styles.frame}>
          <ScaledToWidth width={CARD_WIDTH}>
            <div className={styles.site}>
              <TestimonialCard
                layout="desktop"
                testimonial={testimonialCardData(testimonial)}
                renderRevealedImage={
                  photoUrl
                    ? ({className, alt, isRevealed}) => (
                        <img
                          className={className}
                          src={photoUrl}
                          alt={alt}
                          style={{opacity: isRevealed ? 1 : 0}}
                        />
                      )
                    : undefined
                }
              />
            </div>
          </ScaledToWidth>
        </div>
        <Text size={1} muted>
          {CARD_CAPTION}
        </Text>
      </Stack>
    </>
  )
}
