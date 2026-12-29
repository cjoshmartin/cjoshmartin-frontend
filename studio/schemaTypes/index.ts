import type {SchemaTypeDefinition} from 'sanity'

import {blogPost} from './documents/blog-post'
import {flexPage} from './documents/flex-page'
import {homePage} from './documents/home-page'
import {medium} from './documents/medium'
import {person} from './documents/person'
import {project} from './documents/project'
import {redirect} from './documents/redirect'
import {service} from './documents/service'
import {siteSettings} from './documents/site-settings'
import {studioLinks} from './documents/studio-links'
import {technology} from './documents/technology'
import {testimonial} from './documents/testimonial'
import {blockContent, postBody} from './objects/block-content'
import {carousel, carouselImage} from './objects/carousel'
import {divider} from './objects/divider'
import {imageBlock} from './objects/image-block'
import {imageWithAlt} from './objects/image-with-alt'
import {legacy} from './objects/legacy'
import {linkList, linkListItem} from './objects/link-list'
import {seo} from './objects/seo'
import {cite, source, sources} from './objects/sources'
import {stlModel} from './objects/stl-model'
import {carouselVideo, video} from './objects/video'
import {youtube} from './objects/youtube'

export * from './constants'

/**
 * Every schema type defined by this Studio. The `code` type comes from @sanity/code-input; its
 * plugin registers it in sanity.config.ts.
 */
export const schemaTypes: SchemaTypeDefinition[] = [
  // Documents
  homePage,
  siteSettings,
  blogPost,
  project,
  flexPage,
  person,
  testimonial,
  service,
  medium,
  technology,
  redirect,
  studioLinks,
  // Objects
  blockContent,
  postBody,
  imageWithAlt,
  imageBlock,
  carousel,
  carouselImage,
  carouselVideo,
  sources,
  source,
  cite,
  linkList,
  linkListItem,
  youtube,
  stlModel,
  video,
  divider,
  seo,
  legacy,
]

export {
  blockContent,
  blogPost,
  carousel,
  carouselImage,
  carouselVideo,
  cite,
  divider,
  flexPage,
  homePage,
  imageBlock,
  imageWithAlt,
  legacy,
  linkList,
  linkListItem,
  medium,
  person,
  postBody,
  project,
  redirect,
  seo,
  service,
  siteSettings,
  source,
  sources,
  stlModel,
  studioLinks,
  technology,
  testimonial,
  video,
  youtube,
}
