/*
 * Which pages show the site's own header (nav) and footer. Standalone pages bring their own
 * layout: /design-system has a sidebar of its sections instead (REP-273). The /screen kiosk hides
 * the nav but keeps the footer.
 */

/** Pages that render without the site's nav and footer. */
export const STANDALONE_PATHS: readonly string[] = ['/design-system']

/** True for a standalone page or anything under it. */
export function isStandalonePage(pathname: string): boolean {
  return STANDALONE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

/** True when the page shows the site's sticky header with the nav links. */
export function showsSiteNav(pathname: string): boolean {
  return !pathname.includes('screen') && !isStandalonePage(pathname)
}

/** True when the page shows the site footer. */
export function showsSiteFooter(pathname: string): boolean {
  return !isStandalonePage(pathname)
}
