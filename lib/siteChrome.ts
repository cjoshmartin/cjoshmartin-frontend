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

/** One link in the site header's nav. */
export interface SiteNavLink {
  title: string
  href: string
  /** Shown as the current section (mint, no brackets). */
  active: boolean
}

/**
 * The site header's links and which of them are active on `pathname`. Home is active only on "/";
 * Portfolio on any path containing "projects" (the list, a filtered list, a project page); Blog on
 * any path containing "blog". From app/components/layout/Nav.tsx and ProjectNavLink.tsx (REP-242).
 */
export function siteNavLinks(pathname: string): SiteNavLink[] {
  return [
    { title: 'Home', href: '/', active: pathname === '/' },
    { title: 'Portfolio', href: '/projects', active: pathname.includes('projects') },
    { title: 'Blog', href: '/blog', active: pathname.includes('blog') },
  ]
}
