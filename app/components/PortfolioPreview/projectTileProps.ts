import { stegaClean, type StegaBranded } from '@sanity/client/stega'

import type { ProjectTileProps } from '@/components/design-system/cards/ProjectTile'
import type { PORTFOLIO_PREVIEW_QUERY_RESULT } from '@/sanity.types'
import { hasAsset, imageUrl } from '@/sanity/lib/image'
import { projectLink, tagTitles } from '@/lib/projects'

/** Widest rendition of a project preview image (shown at 150px, GIFs stay animated). */
const PREVIEW_IMAGE_WIDTH = 600

export type ProjectPreviewData = StegaBranded<PORTFOLIO_PREVIEW_QUERY_RESULT>[number]

/** A home page tile's props (all but the section's `surface`), prepared on the server. */
export type ProjectTileData = Omit<ProjectTileProps, 'surface'> & { key: string }

/** Props for the client-side ProjectTile, prepared on the server. */
export function toProjectTileProps(project: ProjectPreviewData): ProjectTileData {
  return {
    key: project._id,
    ...projectLink(project.slug, stegaClean(project.website) ?? undefined, project.hasBody),
    image: hasAsset(project.previewImage) ? imageUrl(project.previewImage, PREVIEW_IMAGE_WIDTH) : undefined,
    imageAlt: stegaClean(project.title) ?? '',
    name: project.title ?? '',
    client: project.client ?? undefined,
    mediums: tagTitles(project.mediums),
    technologies: tagTitles(project.technologies),
  }
}
