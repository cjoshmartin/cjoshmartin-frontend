import {defineArrayMember, defineField, defineType} from 'sanity'

import {altField} from '../shared/alt-field'
import {ImagePrivacyInput} from '../../components/ImagePrivacyInput'
import {PRIVATE_IMAGE_OPTIONS} from '../shared/image-privacy'
import {privateImageValidation} from '../shared/image-validation'
import {studioIcon} from '../../components/StudioIcon'
import {carouselPosterMedia, carouselPosterVideoId, type CarouselPreviewItem} from '../../components/VideoPoster'
import {carouselVideo} from './video'

/** Fewest items (images and videos) a carousel holds: one image is an image block. */
export const CAROUSEL_MIN_IMAGES = 2

/**
 * One image in a carousel (CAROUSEL, docs/carousel-spec.md). Alt text is required: readers can
 * open each image large, and every carousel is new content. Same formats and privacy handling as
 * an image block; the image-privacy Function strips these too.
 */
export const carouselImage = defineType({
  name: 'carouselImage',
  title: 'Image',
  type: 'image',
  icon: studioIcon('photo'),
  options: PRIVATE_IMAGE_OPTIONS,
  components: {input: ImagePrivacyInput},
  fields: [
    altField({required: true}),
    defineField({name: 'caption', type: 'string', description: 'Shown under the image, and in the enlarged view.'}),
  ],
  validation: (rule) => [
    rule.custom((value) => (value?.asset ? true : 'Choose an image or remove it')),
    ...privateImageValidation(rule),
  ],
  preview: {
    select: {media: 'asset', alt: 'alt', caption: 'caption'},
    prepare: ({media, alt, caption}) => ({title: caption || alt || 'Image', media}),
  },
})

const CarouselIcon = studioIcon('carousel-horizontal')

/**
 * Images and videos side by side that readers move through, in blog post and project bodies only
 * (postBody). Clicking one opens it enlarged. The field stays `images` (existing carousels), and
 * holds carouselImage and carouselVideo items.
 */
export const carousel = defineType({
  name: 'carousel',
  title: 'Carousel',
  type: 'object',
  icon: CarouselIcon,
  fields: [
    defineField({
      name: 'images',
      title: 'Images and videos',
      type: 'array',
      description: `At least ${CAROUSEL_MIN_IMAGES} images or videos. Desktop shows up to 3 at a time, phones 1. Videos play muted and loop. Readers can click one to see it large.`,
      of: [defineArrayMember({type: 'carouselImage'}), defineArrayMember({type: carouselVideo.name})],
      options: {layout: 'grid'},
      validation: (rule) =>
        rule
          .required()
          .min(CAROUSEL_MIN_IMAGES)
          .error(`A carousel needs at least ${CAROUSEL_MIN_IMAGES} images or videos. For one image or video, use an image or video block.`),
    }),
  ],
  preview: {
    // Select only `images`, and take the first image's asset from it. Selecting `images.0.asset`
    // too makes the Studio hand `images` over as a plain object ({0: …, 1: …}) instead of an
    // array, so the count read 0.
    // Without an image, the first converted video's poster is the thumbnail (VIDEOTHUMBS). It lives
    // on the MP4's asset document, so the media is a component that loads it.
    select: {images: 'images'},
    prepare: ({images}) => {
      const list = Array.isArray(images) ? (images as CarouselPreviewItem[]) : []
      const mp4 = carouselPosterVideoId(list)
      const media = list.find((item) => item.asset)?.asset ?? (mp4 ? carouselPosterMedia(mp4, CarouselIcon) : undefined)
      return {title: `Carousel: ${carouselCountLabel(list)}`, media: media as never}
    },
  },
})

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "2 images", "1 video", "2 images, 1 video": a carousel's items for its preview. */
export function carouselCountLabel(items: Array<{_type?: string}>): string {
  const videos = items.filter((item) => item._type === carouselVideo.name).length
  const images = items.length - videos
  if (videos === 0) return plural(images, 'image')
  if (images === 0) return plural(videos, 'video')
  return `${plural(images, 'image')}, ${plural(videos, 'video')}`
}
