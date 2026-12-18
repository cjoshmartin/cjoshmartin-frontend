/**
 * The notes under some editors' fields (REP-240, phase 5), from the design. They are text only;
 * components/EditorNote.tsx draws them.
 */

/** The query parameter /projects filters each tag type by (app/projects/__components/ProjectFilteration.tsx). */
export const TAG_FILTER_PARAMS = {medium: 'medium', technology: 'technologies'} as const

export type TagType = keyof typeof TAG_FILTER_PARAMS

/** Under a Medium's or Technology's fields: titles are unique, and the projects list filters by them. */
export function tagNote(type: TagType, title?: unknown): string {
  const shown = typeof title === 'string' && title.trim() ? title.trim() : '<title>'
  return `Titles are unique per type, ignoring case. Projects filter by it: /projects?${TAG_FILTER_PARAMS[type]}=${shown}`
}

/** Under a Redirect's fields: next.config.ts reads redirects once, when the site is built. */
export const REDIRECT_NOTE =
  'Redirects are read when the site is built: a new or changed redirect needs a redeploy.'

/** Under a slug: the address of the document's page, or nothing until it has a slug. */
export function pageNote(path: (slug: string) => string, slug?: unknown): string | undefined {
  return typeof slug === 'string' && slug.trim() ? `Page: ${path(slug.trim())}` : undefined
}
