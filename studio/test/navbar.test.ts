/**
 * The Studio's top bar (REP-240, phase 3): what it shows at each breakpoint, the "+ Create" menu,
 * the staging bar and the safety net that falls back to Sanity's own bar.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {describe, it} from 'node:test'

import {ThemeProvider} from '@sanity/ui'
import {JSDOM} from 'jsdom'
import {act, createElement, type ReactNode} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import type {SchemaTypeDefinition, Template} from 'sanity'

import {CreateMenuView} from '../components/navbar/CreateMenu.tsx'
import {navbarCss} from '../components/navbar/css.ts'
import {StagingBarView} from '../components/navbar/StagingBar.tsx'
import {NavbarBoundary, NavbarStack} from '../components/navbar/StudioNavbar.tsx'
import {
  createEntries,
  filterCreateEntries,
  NAVBAR_BREAKPOINTS,
  navbarLayout,
  navbarSize,
  productionPath,
  searchShortcut,
  STAGING_BAR_TEXT,
} from '../lib/navbar.ts'
import {schemaTypes} from '../schemaTypes/index.ts'
import {CREATE_MENU, templates} from '../structure/templates.ts'
import {studioTheme} from '../theme/theme.ts'

describe('navbarSize', () => {
  it('uses Sanity’s breakpoints, each width belonging to the size it starts', () => {
    const cases: Array<[number, string]> = [
      [320, 'phone'],
      [599, 'phone'],
      [600, 'tablet'],
      [899, 'tablet'],
      [900, 'small'],
      [1199, 'small'],
      [1200, 'laptop'],
      [1799, 'laptop'],
      [1800, 'large'],
      [2560, 'large'],
    ]
    for (const [width, size] of cases) assert.equal(navbarSize(width), size, `${width}px`)
    assert.deepEqual(NAVBAR_BREAKPOINTS, {tablet: 600, small: 900, laptop: 1200, large: 1800})
  })
})

describe('navbarLayout', () => {
  // The plan's "Screen sizes" table.
  it('phone: menu button, workspace icon, +, search icon; create and search fill the screen', () => {
    assert.deepEqual(navbarLayout('phone'), {
      menuButton: true,
      workspaceName: false,
      createLabel: false,
      createMenu: 'fullscreen',
      toolsInBar: false,
      searchBox: false,
      searchFullscreen: true,
      perspectiveInBar: false,
      accountMenu: false,
      stagingBarFull: false,
    })
  })

  it('tablet: the same plus the workspace name; create opens a dialog', () => {
    assert.deepEqual(navbarLayout('tablet'), {
      ...navbarLayout('phone'),
      workspaceName: true,
      createMenu: 'dialog',
    })
  })

  it('small window: "+ Create", the search box and the perspective menu; tools stay in the drawer', () => {
    assert.deepEqual(navbarLayout('small'), {
      menuButton: true,
      workspaceName: true,
      createLabel: true,
      createMenu: 'menu',
      toolsInBar: false,
      searchBox: true,
      searchFullscreen: false,
      perspectiveInBar: true,
      accountMenu: false,
      stagingBarFull: true,
    })
  })

  it('laptop and large: everything in the bar, no menu button', () => {
    const everything = {
      menuButton: false,
      workspaceName: true,
      createLabel: true,
      createMenu: 'menu',
      toolsInBar: true,
      searchBox: true,
      searchFullscreen: false,
      perspectiveInBar: true,
      accountMenu: true,
      stagingBarFull: true,
    }
    assert.deepEqual(navbarLayout('laptop'), everything)
    assert.deepEqual(navbarLayout('large'), everything)
  })

  it('stops the search box at 480px, so it doesn’t stretch on a large monitor', () => {
    assert.match(navbarCss(), /\.studio-search\[data-box\] \{[^}]*max-width: 480px/)
  })
})

describe('searchShortcut', () => {
  it('shows ⌘K on Apple platforms and Ctrl K elsewhere', () => {
    assert.equal(searchShortcut('MacIntel'), '⌘K')
    assert.equal(searchShortcut('iPhone'), '⌘K')
    assert.equal(searchShortcut('Win32'), 'Ctrl K')
    assert.equal(searchShortcut('Linux x86_64'), 'Ctrl K')
    assert.equal(searchShortcut(''), 'Ctrl K')
  })
})

/** The workspace's templates as Sanity builds them: one per document type, then ours. */
function workspaceTemplates(): Template[] {
  const defaults = (schemaTypes as Array<SchemaTypeDefinition & {title?: string}>)
    .filter((type) => type.type === 'document')
    .map((type) => ({id: type.name, title: type.title ?? type.name, schemaType: type.name, value: {}}))
  return (templates as (prev: Template[]) => Template[])(defaults)
}

describe('createEntries', () => {
  const entries = createEntries(workspaceTemplates())

  it('lists the 12 entries in the order REP-240 decided, without Home and Site settings', () => {
    assert.deepEqual(
      entries.map((entry) => entry.title),
      [
        'Blog post · Developer',
        'Blog post · Maker',
        'Project · Developer',
        'Project · Maker',
        'Service · Developer',
        'Service · Maker',
        'Flex page',
        'Person',
        'Testimonial',
        'Medium',
        'Technology',
        'Redirect',
      ],
    )
    assert.deepEqual(
      entries.map((entry) => entry.templateId),
      CREATE_MENU,
    )
  })

  it('labels Medium and Technology "Tag", and nothing else', () => {
    assert.deepEqual(
      entries.filter((entry) => entry.label).map((entry) => [entry.title, entry.label]),
      [
        ['Medium', 'Tag'],
        ['Technology', 'Tag'],
      ],
    )
  })

  it('gives each entry the sidebar’s icon', () => {
    const icons = Object.fromEntries(entries.map((entry) => [entry.templateId, entry.icon]))
    assert.equal(icons['blogPost-maker'], 'rss')
    assert.equal(icons['project-developer'], 'device-laptop')
    assert.equal(icons['service-maker'], 'server')
    assert.equal(icons.testimonial, 'quote')
    assert.equal(icons.medium, 'tag')
  })

  it('leaves out a template the workspace doesn’t have', () => {
    const withoutRedirect = workspaceTemplates().filter((template) => template.id !== 'redirect')
    assert.equal(createEntries(withoutRedirect).length, 11)
  })
})

describe('filterCreateEntries', () => {
  const entries = createEntries(workspaceTemplates())
  const ids = (query: string) => filterCreateEntries(entries, query).map((entry) => entry.templateId)

  it('keeps the three Maker entries for "maker", in any case', () => {
    assert.deepEqual(ids('maker'), ['blogPost-maker', 'project-maker', 'service-maker'])
    assert.deepEqual(ids('MAKER'), ids('maker'))
  })

  it('matches every word, in any order, and the label', () => {
    assert.deepEqual(ids('developer project'), ['project-developer'])
    assert.deepEqual(ids('tag'), ['medium', 'technology'])
    assert.deepEqual(ids('Blog post · Maker'), ['blogPost-maker'])
  })

  it('shows everything when empty and nothing when nothing matches', () => {
    assert.equal(ids('  ').length, 12)
    assert.deepEqual(ids('zzz'), [])
  })
})

function render(node: ReactNode): string {
  return renderToStaticMarkup(createElement(ThemeProvider, {theme: studioTheme('production')}, node))
}

describe('CreateMenuView', () => {
  const entries = createEntries(workspaceTemplates())
  const view = (allowed: (id: string) => boolean, query = '') =>
    render(
      createElement(CreateMenuView, {
        entries: filterCreateEntries(entries, query),
        allowed,
        query,
        onQueryChange: () => undefined,
        onCreate: () => undefined,
      }),
    )
  const buttons = (html: string) =>
    [...html.matchAll(/<button[^>]*data-template="([^"]+)"[^>]*>/g)].map((match) => ({
      id: match[1],
      disabled: / disabled=""/.test(match[0]),
    }))

  it('draws the entries in order with the footnote', () => {
    const html = view(() => true)
    assert.deepEqual(
      buttons(html).map((button) => button.id),
      CREATE_MENU,
    )
    assert.match(html, /Home and Site settings are single documents, so they are not here\./)
  })

  it('disables only the entries you may not create', () => {
    const html = view((id) => id !== 'person' && id !== 'redirect')
    const disabled = buttons(html).filter((button) => button.disabled)
    assert.deepEqual(
      disabled.map((button) => button.id),
      ['person', 'redirect'],
    )
  })

  it('shows what the filter keeps, or says nothing matches', () => {
    assert.deepEqual(
      buttons(view(() => true, 'maker')).map((button) => button.id),
      ['blogPost-maker', 'project-maker', 'service-maker'],
    )
    assert.match(view(() => true, 'zzz'), /Nothing matches “zzz”/)
  })
})

describe('productionPath', () => {
  it('keeps the open list or document, its query and its hash', () => {
    assert.equal(
      productionPath('/staging/structure/maker-projects;project-43'),
      '/production/structure/maker-projects;project-43',
    )
    assert.equal(
      productionPath('/staging/structure/x', '?perspective=drafts', '#top'),
      '/production/structure/x?perspective=drafts#top',
    )
    assert.equal(productionPath('/staging'), '/production')
  })

  it('opens production’s front page for anything else', () => {
    assert.equal(productionPath('/production/structure'), '/production')
    assert.equal(productionPath('/stagingfoo/structure'), '/production')
    assert.equal(productionPath('/'), '/production')
  })
})

describe('StagingBarView', () => {
  it('shows the full text and "Open in production" from 900px', () => {
    const html = render(createElement(StagingBarView, {full: true, href: '/production/structure'}))
    assert.match(html, /<strong>Staging: the test copy\.<\/strong>/)
    assert.ok(html.includes(STAGING_BAR_TEXT.detail))
    assert.match(html, /href="\/production\/structure"[^>]*>\[ Open in production \]<\/a>/)
  })

  it('is one short line under 900px', () => {
    const html = render(createElement(StagingBarView, {full: false, href: '/production'}))
    assert.ok(!html.includes(STAGING_BAR_TEXT.detail))
    assert.match(html, />\[ Production \]<\/a>/)
  })
})

/** Renders in a real DOM, so React runs its error boundaries (server rendering doesn't). */
async function renderInDom(node: ReactNode): Promise<string> {
  const dom = new JSDOM('<!doctype html><div id="root"></div>')
  const globals = globalThis as Record<string, unknown>
  const saved = {window: globals.window, document: globals.document}
  globals.window = dom.window
  globals.document = dom.window.document
  globals.IS_REACT_ACT_ENVIRONMENT = true
  const originalError = console.error
  console.error = () => undefined
  try {
    // Loaded here, after `document` exists.
    const {createRoot} = createRequire(import.meta.url)('react-dom/client') as typeof import('react-dom/client')
    const container = dom.window.document.getElementById('root')!
    const root = createRoot(container)
    await act(async () => root.render(node))
    const html = container.innerHTML
    await act(async () => root.unmount())
    return html
  } finally {
    console.error = originalError
    globals.window = saved.window
    globals.document = saved.document
    dom.window.close()
  }
}

function Crash(): ReactNode {
  throw new Error('The new bar broke')
}

describe('the safety net', () => {
  const stack = (workspaceName: string, topBar: ReactNode) =>
    createElement(NavbarStack, {
      workspaceName,
      topBar,
      fallback: () => createElement('nav', {id: 'sanity-bar'}, 'Sanity’s own bar'),
      stagingBar: createElement('div', {id: 'staging-bar'}, 'Staging'),
    })

  it('shows the new bar while it works', async () => {
    const html = await renderInDom(stack('production', createElement('header', {id: 'new-bar'})))
    assert.match(html, /id="new-bar"/)
    assert.doesNotMatch(html, /sanity-bar/)
  })

  it('shows Sanity’s own bar when the new one crashes, and the staging bar stays', async () => {
    const html = await renderInDom(stack('staging', createElement(Crash)))
    assert.match(html, /id="sanity-bar"/)
    assert.match(html, /id="staging-bar"/)
  })

  it('shows the staging bar only in staging', async () => {
    const production = await renderInDom(stack('production', createElement('header')))
    const staging = await renderInDom(stack('staging', createElement('header')))
    assert.doesNotMatch(production, /staging-bar/)
    assert.match(staging, /id="staging-bar"/)
  })

  it('is a React error boundary', () => {
    assert.deepEqual(NavbarBoundary.getDerivedStateFromError(), {failed: true})
  })
})

describe('Sanity hooks the bar depends on', () => {
  // The search panel is moved under the box by its styled-components id. Sanity is pinned; if an
  // upgrade renames it, the panel goes back to Sanity's centered spot. This test says so first.
  it('still finds Sanity’s search panel by its id', () => {
    const require = createRequire(import.meta.url)
    const libDir = require.resolve('sanity').replace(/index\.[cm]?js$/, '')
    const {readdirSync} = require('node:fs') as typeof import('node:fs')
    const found = readdirSync(libDir)
      .filter((file) => file.endsWith('.js'))
      .some((file) =>
        /displayName: "SearchMotionCard",\s*componentId: "sc-vb8t0f-1"/.test(
          readFileSync(`${libDir}${file}`, 'utf8'),
        ),
      )
    assert.ok(found, 'SearchMotionCard is no longer sc-vb8t0f-1: update the selector in css.ts')
    assert.ok(navbarCss().includes('[class*="sc-vb8t0f-1"]'))
  })
})
