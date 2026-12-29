import { defineQuery } from 'next-sanity'

/*
 * Every GROQ query the site runs. `npm run typegen` in studio/ reads this file and writes the
 * result types to sanity.types.ts (the type of FOO_QUERY is FOO_QUERY_RESULT).
 *
 * Detail lookups always filter on `_type` as well as the slug, so a blog post slug never resolves
 * to a project or flex page and an unknown slug returns null (the page then calls notFound()).
 *
 * Listings sort by the post date, newest first. Wagtail sorted equal dates in page-tree order,
 * which is ascending page id, so `legacy.wagtailId` breaks ties the same way.
 */

/**
 * The MP4 a video block or carousel video plays: only the converted file is ever played (video
 * contract v2). While a block waits for its conversion, or after the conversion failed, file is
 * the original upload, which the site never serves, so this is null.
 */
const convertedVideoUrl = /* groq */ `select(
      defined(file.asset._ref) && file.asset._ref == conversion.outputAssetId && conversion.status == "ready" && file.asset->mimeType == "video/mp4" => file.asset->url
    )`

/**
 * Projection for each item of a blockContent (Portable Text) array, adding the data the custom
 * blocks and annotations need on the page: link targets and file URLs.
 *
 * Video blocks are not spread: they only return the file the site plays (after conversion, the
 * MP4), with its caption and layout. `original`, the upload kept as a reference, is never served,
 * so it is never queried. The same goes for a carousel's videos (CAROUSEL); its images are spread.
 */
const portableTextItemProjection = /* groq */ `{
  _type != "video" => {...},
  _type == "block" => {
    markDefs[]{
      ...,
      _type == "internalLink" => {
        "target": reference->{_type, "slug": slug.current}
      },
      _type == "fileLink" => {
        "url": file.asset->url
      }
    }
  },
  _type == "carousel" => {
    "images": images[]{
      _type != "carouselVideo" => {...},
      _type == "carouselVideo" => {
        _type,
        _key,
        caption,
        "url": ${convertedVideoUrl}
      }
    }
  },
  _type == "stlModel" => {
    "fileUrl": file.asset->url,
    "fileName": file.asset->originalFilename
  },
  _type == "video" => {
    _type,
    _key,
    caption,
    layout,
    "hasFile": defined(file.asset._ref),
    "status": conversion.status,
    // Only the converted MP4 is ever played (convertedVideoUrl).
    "url": ${convertedVideoUrl},
    "filename": file.asset->originalFilename
  }
}`

/**
 * A testimonial as the site's pages show it. No ASCII art: since REP-242 the card draws the dithered
 * photo, so the pages neither fetch nor parse the art.
 */
const testimonialCardFields = /* groq */ `
  _id,
  firstName,
  lastName,
  jobTitle,
  relationship,
  link,
  body,
  image`

const testimonialCardProjection = /* groq */ `{${testimonialCardFields}
}`

/** A testimonial with its stored ASCII art, for /api/testimonials (other sites read the art). */
const testimonialProjection = /* groq */ `{${testimonialCardFields},
  asciiArt
}`

/** Words for the read-time estimate: text of every rich-text block, plus every code block. */
const readingProjection = /* groq */ `
  "readingText": pt::text(body),
  "codeTexts": body[_type == "code"].code
`

/** Fields of a project card on the home page and /projects. */
const projectCardProjection = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  intro,
  client,
  website,
  projectType,
  previewImage,
  "mediums": mediums[]->title,
  "technologies": technologies[]->title,
  "hasBody": coalesce(count(body), 0) > 0
`

/**
 * The home page. Its testimonials are not part of it: they come from TESTIMONIAL_CARDS_QUERY.
 */
export const HOME_PAGE_QUERY = defineQuery(`
  *[_id == "homePage"][0]{
    _id,
    _type,
    title,
    "bio": bio[]${portableTextItemProjection},
    author->{
      firstName,
      lastName,
      jobTitle,
      location,
      email,
      github,
      image
    },
    "services": services[@->audience == $audience]->{
      _id,
      title,
      "description": description[]${portableTextItemProjection},
      link,
      linkText,
      image
    }
  }
`)

/**
 * The Site settings singleton: the site's name, description, default link-preview image and
 * section names, the SEO of the pages that are not documents (lists, contact, utility pages), and
 * the home page's author, who stands in for a post without one.
 */
export const SITE_SETTINGS_QUERY = defineQuery(`
  *[_id == "siteSettings"][0]{
    siteName,
    siteDescription,
    defaultImage,
    favicon,
    blogSection,
    projectsSection,
    blogPage,
    projectsPage,
    clientProjectsPage,
    personalProjectsPage,
    startAProjectPage,
    screenPage,
    settingsPage,
    asciiPage,
    "owner": *[_id == "homePage"][0].author->{firstName, lastName}
  }
`)

/**
 * Every published testimonial, newest first: the home page rotates them (TESTIMONIAL_CARDS_QUERY,
 * without the art), and /api/testimonials serves them. A new testimonial shows once it is
 * published; nothing else needs to list it. The nine migrated testimonials were created at the same
 * moment, so their Wagtail ids, the order they were written in, break the tie.
 */
export const TESTIMONIALS_QUERY = defineQuery(`
  *[_type == "testimonial"] | order(_createdAt desc, _id desc) ${testimonialProjection}
`)

/** TESTIMONIALS_QUERY without the ASCII art, for the home page's rotation. */
export const TESTIMONIAL_CARDS_QUERY = defineQuery(`
  *[_type == "testimonial"] | order(_createdAt desc, _id desc) ${testimonialCardProjection}
`)

/**
 * A testimonial's own page, /testimonials/<slug> (REP-239): the card's fields, and the listed
 * projects of the given audience that use it, newest first.
 */
export const TESTIMONIAL_PAGE_QUERY = defineQuery(`
  *[_type == "testimonial" && slug.current == $slug][0]{${testimonialCardFields},
    "projects": *[
      _type == "project"
      && audience == $audience
      && defined(slug.current)
      && isUnlisted != true
      && references(^._id)
    ] | order(date desc, legacy.wagtailId asc){
      _id,
      title,
      "slug": slug.current
    }
  }
`)

/** One testimonial's stored art, for /api/testimonials/<id>/ascii-art. */
export const TESTIMONIAL_ASCII_ART_QUERY = defineQuery(`
  *[_type == "testimonial" && _id == $id][0]{ _id, asciiArt }
`)

export const HOME_PAGE_SEO_QUERY = defineQuery(`
  *[_id == "homePage"][0]{
    seo,
    "authorImage": author->image,
    "author": author->{firstName, lastName, jobTitle, location, github}
  }
`)

export const PORTFOLIO_PREVIEW_QUERY = defineQuery(`
  *[
    _type == "project"
    && defined(slug.current)
    && projectType == $projectType
    && audience == $audience
    && isUnlisted != true
  ] | order(date desc, legacy.wagtailId asc)[0...3]{
    ${projectCardProjection}
  }
`)

export const PROJECTS_LIST_QUERY = defineQuery(`
  *[
    _type == "project"
    && defined(slug.current)
    && audience == $audience
    && isUnlisted != true
  ] | order(date desc, legacy.wagtailId asc){
    ${projectCardProjection},
    "heroImages": heroMedia[_type == "imageWithAlt"],
    ${readingProjection}
  }
`)

export const PROJECT_QUERY = defineQuery(`
  *[_type == "project" && slug.current == $slug][0]{
    _id,
    _type,
    title,
    "slug": slug.current,
    isUnlisted,
    client,
    heroMedia,
    previewImage,
    "mediums": mediums[]->title,
    "technologies": technologies[]->title,
    "testimonials": testimonials[]->${testimonialCardProjection},
    "body": body[]${portableTextItemProjection}
  }
`)

export const PROJECT_SEO_QUERY = defineQuery(`
  *[_type == "project" && slug.current == $slug][0]{
    title,
    intro,
    date,
    _updatedAt,
    isUnlisted,
    seo,
    "author": author->{firstName, lastName},
    previewImage,
    "technologies": technologies[]->title
  }
`)

export const BLOG_LIST_QUERY = defineQuery(`
  *[_type == "blogPost" && defined(slug.current) && isUnlisted != true]
    | order(date desc, legacy.wagtailId asc){
    _id,
    title,
    "slug": slug.current,
    date,
    intro,
    "heroImage": heroMedia[0...1][_type == "imageWithAlt"][0],
    ${readingProjection}
  }
`)

export const RECOMMENDED_POSTS_QUERY = defineQuery(`
  *[
    _type == "blogPost"
    && defined(slug.current)
    && slug.current != $slug
    && isUnlisted != true
  ] | order(date desc, legacy.wagtailId asc)[0...3]{
    _id,
    title,
    "slug": slug.current,
    intro,
    "heroImage": heroMedia[0...1][_type == "imageWithAlt"][0],
    ${readingProjection}
  }
`)

export const BLOG_POST_QUERY = defineQuery(`
  *[_type == "blogPost" && slug.current == $slug][0]{
    _id,
    _type,
    title,
    "slug": slug.current,
    date,
    isUnlisted,
    heroMedia,
    author->{
      firstName,
      lastName,
      jobTitle,
      location,
      email,
      "bio": bio[]${portableTextItemProjection},
      image
    },
    "body": body[]${portableTextItemProjection}
  }
`)

export const BLOG_POST_SEO_QUERY = defineQuery(`
  *[_type == "blogPost" && slug.current == $slug][0]{
    title,
    intro,
    date,
    _updatedAt,
    isUnlisted,
    seo,
    "author": author->{firstName, lastName},
    "heroImage": heroMedia[0...1][_type == "imageWithAlt"][0]
  }
`)

export const FLEX_PAGE_QUERY = defineQuery(`
  *[_type == "flexPage" && slug.current == $slug][0]{
    _id,
    _type,
    title,
    "body": body[]${portableTextItemProjection}
  }
`)

export const FLEX_PAGE_SEO_QUERY = defineQuery(`
  *[_type == "flexPage" && slug.current == $slug][0]{
    title,
    seo
  }
`)

export const SCREEN_PROJECTS_QUERY = defineQuery(`
  *[_type == "project" && defined(slug.current) && isUnlisted != true]
    | order(date desc, legacy.wagtailId asc){
    _id,
    title,
    previewImage,
    "mediums": mediums[]->title,
    "technologies": technologies[]->title,
    "testimonial": testimonials[0]->${testimonialCardProjection}
  }
`)

/**
 * The pages /sitemap.xml lists: the home page, every listed blog post and project, and every
 * testimonial page (REP-239). A document without a slug has no page, so it is left out: before the
 * testimonial-slugs migration, no testimonial is listed.
 */
export const SITEMAP_QUERY = defineQuery(`
  *[
    _type in ["homePage", "blogPost", "project", "testimonial"]
    && (_type == "homePage" || (defined(slug.current) && isUnlisted != true))
  ] | order(_type asc, date desc, slug.current asc){
    _type,
    "slug": slug.current,
    _updatedAt
  }
`)

/** Documents that have a body (Portable Text) a design-system demo can show a block from. */
const designSystemBodyTypes = /* groq */ `_type in ["blogPost", "project"]`

/**
 * The live content of the demos on /design-system (REP-273): for each demo, the newest published
 * document that has what it needs, of any audience, listed or not. Blog posts and projects sort by
 * their date, testimonials and services by when they were created. A demo whose field comes back
 * null shows a one-line note instead.
 */
export const DESIGN_SYSTEM_QUERY = defineQuery(`{
  "post": *[_type == "blogPost" && defined(slug.current)]
    | order(date desc, legacy.wagtailId asc)[0]{
    _id,
    title,
    "slug": slug.current,
    date,
    intro,
    "heroImage": heroMedia[0...1][_type == "imageWithAlt"][0],
    ${readingProjection}
  },
  "postWithHeadings": *[_type == "blogPost" && count(body[_type == "block" && style in ["h1", "h2", "h3", "h4", "h5", "h6"]]) > 0]
    | order(date desc, legacy.wagtailId asc)[0]{
    title,
    "slug": slug.current,
    "body": body[]${portableTextItemProjection}
  },
  "codeBlock": *[${designSystemBodyTypes} && count(body[_type == "code"]) > 0]
    | order(date desc, legacy.wagtailId asc)[0]{
    _type,
    title,
    "slug": slug.current,
    "code": body[_type == "code"][0]{ code, language }
  },
  "model": *[${designSystemBodyTypes} && count(body[_type == "stlModel" && defined(file.asset)]) > 0]
    | order(date desc, legacy.wagtailId asc)[0]{
    _type,
    title,
    "slug": slug.current,
    "model": body[_type == "stlModel" && defined(file.asset)][0]{ "fileUrl": file.asset->url, "fileName": file.asset->originalFilename }
  },
  "video": *[${designSystemBodyTypes} && count(body[_type == "video" && conversion.status == "ready"]) > 0]
    | order(date desc, legacy.wagtailId asc)[0]{
    _type,
    title,
    "slug": slug.current,
    "videos": body[_type == "video"]${portableTextItemProjection}
  },
  "clientProject": *[_type == "project" && defined(slug.current) && projectType == "CLI"]
    | order(date desc, legacy.wagtailId asc)[0]{
    ${projectCardProjection},
    "heroImages": heroMedia[_type == "imageWithAlt"],
    ${readingProjection}
  },
  "personalProject": *[_type == "project" && defined(slug.current) && projectType == "PER"]
    | order(date desc, legacy.wagtailId asc)[0]{
    ${projectCardProjection},
    "heroImages": heroMedia[_type == "imageWithAlt"],
    ${readingProjection}
  },
  "projects": *[_type == "project" && defined(slug.current)]
    | order(date desc, legacy.wagtailId asc)[0...3]{
    ${projectCardProjection}
  },
  "service": *[_type == "service"] | order(_createdAt desc, _id desc)[0]{
    _id,
    title,
    "description": pt::text(description),
    link,
    linkText,
    image
  },
  "home": *[_id == "homePage"][0]{
    "bio": pt::text(bio),
    author->{
      firstName,
      lastName,
      jobTitle,
      location,
      email,
      github,
      image,
      "bio": pt::text(bio)
    }
  },
  "testimonial": *[_type == "testimonial" && defined(image.asset)] | order(_createdAt desc, _id desc)[0]{
    _id,
    firstName,
    lastName,
    jobTitle,
    relationship,
    link,
    "body": pt::text(body),
    image
  },
  "technologies": *[_type == "technology"]{ title, "count": count(*[_type == "project" && references(^._id)]) },
  "mediums": *[_type == "medium"]{ title, "count": count(*[_type == "project" && references(^._id)]) }
}`)
