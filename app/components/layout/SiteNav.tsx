'use client'

import { usePathname } from 'next/navigation'

import { SiteHeader } from '@/components/design-system/navigation/SiteHeader'
import { showsSiteNav, siteNavLinks } from '@/lib/siteChrome'

interface SiteNavProps {
  /**
   * The path the request asked for (the `x-pathname` header proxy.ts sets). Used only until the
   * router knows the path, so the server-rendered header is right even where usePathname has none.
   */
  requestPathname: string
}

/**
 * The site's sticky header, with the link for the current page active. The root layout renders it
 * once and keeps it across client-side navigations (next/link in the cards and buttons), so it
 * reads the path with usePathname and re-renders on each navigation: from "/" to a project,
 * Portfolio becomes the active link, not Home. Pages without the nav (lib/siteChrome.ts) get none.
 */
export function SiteNav({ requestPathname }: SiteNavProps) {
  const pathname = usePathname() ?? requestPathname
  if (!showsSiteNav(pathname)) return null
  return (
    <SiteHeader
      links={siteNavLinks(pathname)}
      // Spans the window, not just the 1200px column it sits in.
      style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)' }}
    />
  )
}
