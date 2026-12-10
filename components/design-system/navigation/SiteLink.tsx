import type { ComponentProps } from 'react'
import Link from 'next/link'

/*
 * The link element the design-system components render for an href: a next/link for a page of this
 * site, so following it is a client-side navigation with prefetch (as the site's own links were),
 * and a plain <a> for anything else. Not a listed component: Button, PostCard and ProjectTile use it.
 */

/**
 * True for a path on this site ("/projects?medium=Web"), which next/link can navigate to. False for
 * other sites, protocol-relative URLs, mailto:, "#", and the standalone /design-system page.
 */
export function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//') && !/^\/design-system(?=$|[/?#])/.test(href)
}

export type SiteLinkProps = ComponentProps<'a'> & { href: string }

/** A next/link for an internal href without a target; a plain <a> otherwise (new tabs, other sites). */
export function SiteLink({ href, target, ...props }: SiteLinkProps) {
  if (isInternalHref(href) && (!target || target === '_self')) {
    return <Link href={href} {...props} />
  }
  return <a href={href} target={target} {...props} />
}
