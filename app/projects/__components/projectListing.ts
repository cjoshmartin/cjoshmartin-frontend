import { stegaClean } from '@sanity/client/stega'

import { projectLink, tagTitles } from '@/lib/projects'
import { readingMinutes } from '@/lib/portableText'
import { hasAsset, imageUrl, type SanityImageValue } from '@/sanity/lib/image'
import type { ProjectListItem } from '@/sanity/lib/types'

/** Widest rendition of a project card thumbnail. */
const THUMBNAIL_WIDTH = 960

/** A project card on /projects (a ProjectCard), prepared on the server. */
export interface ProjectListingData {
  key: string
  /** The project's page, or its website when it has no case study. */
  href: string
  /** Links to the website in a new tab (no case study). */
  external: boolean
  title: string
  /** The title without stega characters, for the thumbnail's alt attribute. */
  imageAlt: string
  intro: string
  client?: string
  /** "CLI" or "PER". */
  projectType?: string
  mediums: string[]
  technologies: string[]
  /** Thumbnail URL. */
  thumbnail?: string
  readMinutes: number
}

/** The content image, then the preview image, then the first hero image (as the old site did). */
function thumbnailOf(project: ProjectListItem): ProjectListingData['thumbnail'] {
  const candidates: Array<SanityImageValue | null | undefined> = [
    project.contentImage,
    project.previewImage,
    ...(project.heroImages ?? []),
  ]
  const image = candidates.find(hasAsset)
  return image ? imageUrl(image, THUMBNAIL_WIDTH) : undefined
}

export function toProjectListingData(project: ProjectListItem): ProjectListingData {
  return {
    key: project._id,
    ...projectLink(project.slug, stegaClean(project.website) ?? undefined, project.hasBody),
    title: project.title ?? '',
    imageAlt: stegaClean(project.title) ?? '',
    intro: project.intro ?? '',
    client: project.client ?? undefined,
    projectType: stegaClean(project.projectType) ?? undefined,
    mediums: tagTitles(project.mediums),
    technologies: tagTitles(project.technologies),
    thumbnail: thumbnailOf(project),
    readMinutes: readingMinutes({ text: project.readingText, codeTexts: project.codeTexts }),
  }
}
