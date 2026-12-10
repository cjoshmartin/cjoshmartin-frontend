import { stegaClean } from '@sanity/client/stega'
import moment from 'moment'

import { tagTitles } from '@/app/components/PortfolioPreview/tagTitles'
import { getHeadings, readingMinutes } from '@/lib/portableText'
import { hasAsset, imageUrl, type SanityImageValue } from '@/sanity/lib/image'
import type { DESIGN_SYSTEM_QUERY_RESULT } from '@/sanity.types'

import type { DemoData, DemoImage, DemoSource, ProjectDemo } from './demoTypes'
import { paragraphs } from './paragraphs'

/*
 * Turns DESIGN_SYSTEM_QUERY's result into the props of the /design-system demos: image URLs,
 * reading times, formatted dates and links, worked out on the server.
 */

/** Widest image a demo shows (the 720px article column, at 1.5×). */
const IMAGE_WIDTH = 1080

/** Blocks of the RichText demo, from the post's first heading. */
const RICH_TEXT_BLOCKS = 8

/** Rough length of the MediaWrap demo's text, about the export's sample. */
const WRAP_CHARS = 1800

/** The page fetches without stega, so the strings are plain (stegaClean below is only a safeguard). */
type Result = DESIGN_SYSTEM_QUERY_RESULT

function image(value: (SanityImageValue & { alt?: string | null }) | null | undefined, fallbackAlt: string): DemoImage | undefined {
  if (!hasAsset(value)) return undefined
  return { url: imageUrl(value, IMAGE_WIDTH), alt: value.alt?.trim() || fallbackAlt }
}

function firstImage(values: Array<(SanityImageValue & { alt?: string | null }) | null | undefined>, fallbackAlt: string): DemoImage | undefined {
  const found = values.find(hasAsset)
  return found ? image(found, fallbackAlt) : undefined
}

function pagePath(type: 'blogPost' | 'project', slug: string | null | undefined): string {
  if (!slug) return '#'
  return type === 'blogPost' ? `/blog/${slug}` : `/projects/${slug}`
}

function source(type: 'blogPost' | 'project', title: string | null | undefined, slug: string | null | undefined): DemoSource {
  return { title: title?.trim() || 'Untitled', href: pagePath(type, slug) }
}

/** Whole paragraphs from the start of the text, up to about `maxChars` characters (at least one). */
export function excerpt(text: string | null | undefined, maxChars: number): string {
  const out: string[] = []
  let length = 0
  for (const paragraph of paragraphs(text)) {
    if (out.length > 0 && length + paragraph.length > maxChars) break
    out.push(paragraph)
    length += paragraph.length
  }
  return out.join(' ')
}

type ProjectResult = NonNullable<Result['clientProject']> | NonNullable<Result['personalProject']> | Result['projects'][number]

function project(value: ProjectResult): ProjectDemo {
  const title = value.title?.trim() || 'Untitled'
  const website = value.website?.trim() || undefined
  // As on /projects (isNoContent): a project with a website and no case study links out.
  const external = Boolean(website) && !value.hasBody
  const href = external && website ? website : pagePath('project', value.slug)
  return {
    source: { title, href },
    href,
    title,
    kind: stegaClean(value.projectType) === 'PER' ? 'personal' : 'client',
    external,
    minutes: 'readingText' in value ? readingMinutes({ text: value.readingText, codeTexts: value.codeTexts }) : 0,
    client: value.client?.trim() || undefined,
    mediums: tagTitles(value.mediums),
    technologies: tagTitles(value.technologies),
    intro: value.intro ?? '',
    // Cards use the content image first (as /projects does); home page tiles use the preview image.
    image: firstImage('heroImages' in value ? [value.contentImage, value.previewImage, ...(value.heroImages ?? [])] : [value.previewImage, value.contentImage], title),
  }
}

/** Tag title → project count, most used first; unused tags are left out. */
function tagCounts(tags: Result['technologies']): Record<string, number> {
  return Object.fromEntries(
    tags
      .map((tag) => ({ title: stegaClean(tag.title)?.trim() ?? '', count: tag.count }))
      .filter((tag) => tag.title && tag.count > 0)
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
      .map((tag) => [tag.title, tag.count]),
  )
}

export function toDemoData(result: Result): DemoData {
  const { post, postWithHeadings, codeBlock, model, video, clientProject, personalProject, projects, service, home, testimonial } = result

  const outlineBody = postWithHeadings?.body ?? []
  const firstHeading = outlineBody.findIndex((block) => block._type === 'block' && /^h[1-6]$/.test(block.style ?? ''))
  const readyVideo = video?.videos?.find((block) => block.url)
  const author = home?.author

  return {
    post: post
      ? {
          source: source('blogPost', post.title, post.slug),
          title: post.title?.trim() || 'Untitled',
          minutes: readingMinutes({ text: post.readingText, codeTexts: post.codeTexts }),
          date: post.date ? moment.utc(post.date).format('MMMM DD, YYYY') : '',
          intro: post.intro ?? '',
          image: image(post.heroImage, post.title ?? ''),
        }
      : null,
    outline:
      postWithHeadings && firstHeading >= 0
        ? {
            source: source('blogPost', postWithHeadings.title, postWithHeadings.slug),
            headings: getHeadings(outlineBody).map(({ id, title, level }) => ({ id, title, level })),
            blocks: outlineBody.slice(firstHeading, firstHeading + RICH_TEXT_BLOCKS),
          }
        : null,
    code: codeBlock?.code?.code
      ? { source: source(codeBlock._type, codeBlock.title, codeBlock.slug), code: codeBlock.code.code, language: codeBlock.code.language ?? undefined }
      : null,
    model: model?.model?.fileUrl
      ? {
          source: source(model._type, model.title, model.slug),
          url: model.model.fileUrl,
          name: model.model.fileName ?? 'model.stl',
          scale: model.model.scale ?? undefined,
        }
      : null,
    video: video && readyVideo?.url ? { source: source(video._type, video.title, video.slug), url: readyVideo.url } : null,
    clientProject: clientProject ? project(clientProject) : null,
    personalProject: personalProject ? project(personalProject) : null,
    tiles: projects.map(project),
    wrap:
      clientProject && clientProject.readingText.trim()
        ? {
            source: source('project', clientProject.title, clientProject.slug),
            text: excerpt(clientProject.readingText, WRAP_CHARS),
            textBefore: paragraphs(clientProject.readingText)[0] ?? '',
            textAfter: excerpt(paragraphs(clientProject.readingText).slice(1).join('\n\n'), WRAP_CHARS),
            image: firstImage([clientProject.contentImage, clientProject.previewImage, ...(clientProject.heroImages ?? [])], clientProject.title ?? ''),
          }
        : null,
    service: service
      ? {
          source: { title: service.title?.trim() || 'Untitled', href: service.link ?? '#' },
          title: service.title?.trim() || 'Untitled',
          description: service.description,
          href: service.link ?? undefined,
          linkText: service.linkText ?? undefined,
          image: image(service.image, service.title ?? ''),
        }
      : null,
    author: author
      ? {
          source: { title: 'Home page author', href: '/' },
          firstName: author.firstName ?? '',
          lastName: author.lastName ?? '',
          jobTitle: author.jobTitle ?? '',
          location: author.location ?? '',
          email: author.email ?? undefined,
          github: author.github ?? undefined,
          image: image(author.image, [author.firstName, author.lastName].filter(Boolean).join(' ')),
          bio: author.bio,
          homeBio: home?.bio ?? '',
        }
      : null,
    testimonial: testimonialDemo(testimonial),
    mediums: tagCounts(result.mediums),
    technologies: tagCounts(result.technologies),
  }
}

function testimonialDemo(testimonial: Result['testimonial']): DemoData['testimonial'] {
  const name = [testimonial?.firstName, testimonial?.lastName].filter(Boolean).join(' ')
  const photo = image(testimonial?.image, name)
  if (!testimonial || !photo) return null
  return {
    source: { title: name || 'Testimonial', href: '/' },
    firstName: testimonial.firstName ?? '',
    lastName: testimonial.lastName ?? '',
    jobTitle: testimonial.jobTitle ?? '',
    relationship: testimonial.relationship ?? '',
    link: testimonial.link ?? undefined,
    body: testimonial.body,
    image: photo,
  }
}
