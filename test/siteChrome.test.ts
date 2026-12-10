/**
 * The site chrome after REP-242: the layout renders the design system's SiteHeader, SiteFooter,
 * Banner, Spinner and Button in place of the site's own Nav, Footer, UnlistedBanner, Loader and
 * draft-mode button, and those old files are gone. Nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { Button, type ButtonProps } from '../components/design-system/actions/Button.tsx'
import { Banner } from '../components/design-system/feedback/Banner.tsx'
import { SiteHeader } from '../components/design-system/navigation/SiteHeader.tsx'
import { siteNavLinks } from '../lib/siteChrome.ts'
import { SiteNav } from '../app/components/layout/SiteNav.tsx'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** The titles of the links siteNavLinks marks active on `pathname`. */
const activeOn = (pathname: string) => siteNavLinks(pathname).filter((link) => link.active).map((link) => link.title)

describe('siteNavLinks', () => {
  it('links Home, Portfolio and Blog, in that order', () => {
    assert.deepEqual(
      siteNavLinks('/').map(({ title, href }) => ({ title, href })),
      [
        { title: 'Home', href: '/' },
        { title: 'Portfolio', href: '/projects' },
        { title: 'Blog', href: '/blog' },
      ],
    )
  })

  it('marks Home active on "/" only', () => {
    assert.deepEqual(activeOn('/'), ['Home'])
    assert.deepEqual(activeOn('/start-a-project'), [])
  })

  it('marks Portfolio active on any path containing "projects"', () => {
    for (const path of ['/projects', '/projects/a-client-project', '/my-projects']) assert.deepEqual(activeOn(path), ['Portfolio'], path)
  })

  it('marks Blog active on any path containing "blog"', () => {
    for (const path of ['/blog', '/blog/a-post', '/old-blog']) assert.deepEqual(activeOn(path), ['Blog'], path)
  })
})

/** Each <a> in the markup: its href and its text. */
function anchors(markup: string): { href: string; text: string }[] {
  return Array.from(markup.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g), ([, href, text]) => ({ href: href!, text: text! }))
}

describe('SiteHeader', () => {
  const render = (props: Parameters<typeof SiteHeader>[0]) => renderToStaticMarkup(createElement(SiteHeader, { showAscii: false, ...props }))

  it('renders each link active that sets active, whatever activeHref says', () => {
    const markup = render({
      activeHref: '/',
      links: [
        { title: 'Home', href: '/', active: false },
        { title: 'Portfolio', href: '/projects', active: true },
        { title: 'Blog', href: '/blog', active: true },
      ],
    })
    assert.deepEqual(anchors(markup), [
      { href: '/', text: '[Home]' },
      { href: '/projects', text: 'Portfolio' },
      { href: '/blog', text: 'Blog' },
    ])
  })

  it('still marks the activeHref link when the links set no active', () => {
    assert.deepEqual(anchors(render({ activeHref: '/blog' })).map((a) => a.text), ['[Home]', '[Portfolio]', 'Blog'])
  })

  it('renders the site nav for a project page with Portfolio active', () => {
    assert.deepEqual(anchors(render({ links: siteNavLinks('/projects/a-project') })), [
      { href: '/', text: '[Home]' },
      { href: '/projects', text: 'Portfolio' },
      { href: '/blog', text: '[Blog]' },
    ])
  })

  it('applies style overrides to the header and keeps it sticky', () => {
    const markup = render({ style: { width: '100vw', marginLeft: 'calc(50% - 50vw)' } })
    const header = markup.match(/<header style="([^"]*)"/)?.[1] ?? ''
    assert.match(header, /position:sticky/)
    assert.match(header, /width:100vw/)
    assert.match(header, /margin-left:calc\(50% - 50vw\)/)
  })
})

describe('SiteNav (the header in the root layout)', () => {
  /** SiteNav rendered at `router` (what usePathname returns; null outside the router) for a request to `request`. */
  const renderAt = (request: string, router: string | null) =>
    renderToStaticMarkup(createElement(PathnameContext.Provider, { value: router }, createElement(SiteNav, { requestPathname: request })))

  it('follows client-side navigation: the active link comes from the router, not the first request', () => {
    // The layout rendered for "/" and stays; next/link then navigated to a project, then to the blog.
    assert.deepEqual(anchors(renderAt('/', '/projects/a-project')).map((a) => a.text), ['[Home]', 'Portfolio', '[Blog]'])
    assert.deepEqual(anchors(renderAt('/', '/blog')).map((a) => a.text), ['[Home]', '[Portfolio]', 'Blog'])
  })

  it('uses the request path when the router has none', () => {
    assert.deepEqual(anchors(renderAt('/blog/a-post', null)).map((a) => a.text), ['[Home]', '[Portfolio]', 'Blog'])
  })

  it('renders no header where the site nav is hidden (the /screen kiosk, /design-system)', () => {
    assert.equal(renderAt('/', '/screen'), '')
    assert.equal(renderAt('/design-system', '/design-system'), '')
    assert.equal(renderAt('/screen', null), '')
  })

  it('spans the window, not just the column it sits in', () => {
    assert.match(renderAt('/', '/'), /<header style="[^"]*width:100vw;margin-left:calc\(50% - 50vw\)/)
  })
})

describe('app/layout.tsx', () => {
  const layout = read('app/layout.tsx')

  it('renders the header through SiteNav, with the request path for the first paint', () => {
    assert.match(layout, /<SiteNav requestPathname=\{pathname\} \/>/)
    assert.doesNotMatch(layout, /<SiteHeader/)
  })

  it('shows the Spinner while a page loads', () => {
    assert.match(layout, /<Suspense fallback=\{<Spinner \/>\}>/)
  })

  it('draws the page background with the design system AsciiFluid, fixed behind everything', () => {
    assert.match(layout, /<AsciiFluid style=\{\{ position: 'fixed', zIndex: -10 \}\} \/>/)
  })
})

describe('Banner', () => {
  it('shows the unlisted-page notice by default, in bold', () => {
    const markup = renderToStaticMarkup(createElement(Banner))
    assert.match(markup, /<b><p[^>]*>This page is unlisted\. It is not publically available, and only viewable with link shared\.<\/p><\/b>/)
  })

  it('is sticky, white with black text', () => {
    const style = renderToStaticMarkup(createElement(Banner)).match(/<div role="status" style="([^"]*)"/)?.[1] ?? ''
    assert.match(style, /position:sticky/)
    assert.match(style, /background-color:var\(--surface-paper\)/)
    assert.match(style, /color:var\(--on-surface-light\)/)
  })

  it('is what unlisted blog posts and projects show', () => {
    for (const page of ['app/blog/[slug]/page.tsx', 'app/projects/[slug]/page.tsx']) {
      assert.match(read(page), /\{isUnlisted && <Banner \/>\}/, page)
    }
  })
})

describe('Button', () => {
  it('is a plain button by default and a submit button with type="submit"', () => {
    assert.match(renderToStaticMarkup(createElement(Button, { children: 'Go' } as ButtonProps)), /^<button type="button"/)
    assert.match(renderToStaticMarkup(createElement(Button, { type: 'submit', children: 'Go' } as ButtonProps)), /^<button type="submit"/)
  })

  it('submits the draft-mode form', () => {
    assert.match(read('app/components/DisableDraftMode/DisableDraftMode.tsx'), /<Button type="submit">Exit preview \(Draft Mode\)<\/Button>/)
  })
})

describe('the replaced chrome components', () => {
  const removed = [
    'app/components/layout/Nav.tsx',
    'app/components/layout/ProjectNavLink.tsx',
    'app/components/layout/Footer.tsx',
    'app/components/layout/layout.module.css',
    'app/components/layout/LazyAsciiFluid.tsx',
    'app/components/Loader',
    'app/components/UnlistedBanner',
  ]

  /** Every .ts/.tsx/.css file under a directory. */
  function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) return sources(path)
      return /\.(tsx?|css)$/.test(name) ? [path] : []
    })
  }

  it('are deleted', () => {
    for (const path of removed) assert.equal(existsSync(join(ROOT, path)), false, path)
  })

  it('are not imported anywhere', () => {
    const imports = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g
    for (const file of ['app', 'components', 'lib'].flatMap((dir) => sources(join(ROOT, dir)))) {
      for (const [, spec] of Array.from(read(relative(ROOT, file)).matchAll(imports))) {
        for (const path of ['layout/Nav', 'layout/ProjectNavLink', 'layout/Footer', 'layout/layout.module.css', 'layout/LazyAsciiFluid', 'components/Loader', 'components/UnlistedBanner', '../Loader/', './Nav', './Footer', './ProjectNavLink']) {
          assert.ok(!spec!.includes(path), `${relative(ROOT, file)} imports ${spec}`)
        }
      }
    }
  })
})
