import { stegaClean } from '@sanity/client/stega'

/**
 * A project's `projectType` value in Sanity, which is also the /projects `project_type` filter.
 * A const object, not an enum, so plain Node (`npm test`) can load it.
 */
export const ProjectType = {
  Client: "CLI",
  Personal: "PER",
} as const
export type ProjectType = (typeof ProjectType)[keyof typeof ProjectType]

/**
 * Titles of a project's mediums or technologies, in their stored order. References to tags that
 * are missing or unpublished come back as null and are skipped. Titles are cleaned of stega
 * characters because they are used as filter values, counts and URLs, not only as text.
 */
export function tagTitles(titles: ReadonlyArray<string | null> | null | undefined): string[] {
  return (titles ?? [])
    .map((title) => stegaClean(title)?.trim())
    .filter((title): title is string => Boolean(title))
}

/** A project with a website but no body links straight to the website instead of its own page. */
export function isNoContent(website?: string, hasBody?: boolean) {
  return (website ?? "").length > 0 && !hasBody;
}

/**
 * Where a project card or tile links: the project's page, or its website (in a new tab) when it
 * has no case study (isNoContent).
 */
export function projectLink(slug: string | null | undefined, website?: string, hasBody?: boolean): { href: string; external: boolean } {
  const external = isNoContent(website, hasBody)
  return { href: external && website ? website : `/projects/${slug}`, external }
}
