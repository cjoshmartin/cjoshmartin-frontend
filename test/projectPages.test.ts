/**
 * The project pages after REP-242: /projects filters with TagFilter, Tag and ClearFiltersButton and
 * lists ProjectCards; a project page uses BackLink, PageTitle and Tag; the home page previews are
 * ProjectTiles with a design-system Button. The filter rules and URLs are the old ones. Nothing here
 * reads Sanity.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { ProjectPreviewSection } from '../app/components/PortfolioPreview/ProjectPreviewSection.tsx'
import {
  activeFilters,
  filterHref,
  filterProjects,
  mediumCounts,
  technologyCounts,
} from '../app/projects/__components/projectFilters.ts'
import { ClearFiltersButton } from '../components/design-system/filters/ClearFiltersButton.tsx'
import { Tag } from '../components/design-system/filters/Tag.tsx'
import { TagFilter } from '../components/design-system/filters/TagFilter.tsx'
import { BackLink } from '../components/design-system/navigation/BackLink.tsx'
import { isNoContent, projectLink, ProjectType, tagTitles } from '../lib/projects.ts'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const hrefs = (markup: string) => Array.from(markup.matchAll(/<a\b[^>]*href="([^"]*)"/g), (m) => m[1]!.replaceAll('&amp;', '&'))

const PROJECTS = [
  { name: 'a', projectType: 'CLI', mediums: ['Mobile'], technologies: ['React Native', 'SWR'] },
  { name: 'b', projectType: 'CLI', mediums: ['Web'], technologies: ['Next.JS', 'React.js'] },
  { name: 'c', projectType: 'PER', mediums: ['Web'], technologies: ['Next.JS', 'CSS'] },
  { name: 'd', projectType: 'PER', mediums: ['Mobile', 'Web'], technologies: ['React Native'] },
]
const names = (projects: typeof PROJECTS) => projects.map((p) => p.name)

describe('the /projects filters', () => {
  it('read one value per param, the first of a repeated one, and ignore project_audience', () => {
    assert.deepEqual(activeFilters({ medium: ['Web', 'Mobile'], project_audience: 'DEV', technologies: 'SWR', x: undefined }), {
      medium: 'Web',
      technologies: 'SWR',
    })
  })

  it('show every project without a filter, else the ones matching every filter', () => {
    assert.deepEqual(names(filterProjects(PROJECTS, {})), ['a', 'b', 'c', 'd'])
    assert.deepEqual(names(filterProjects(PROJECTS, { project_type: 'PER' })), ['c', 'd'])
    assert.deepEqual(names(filterProjects(PROJECTS, { medium: 'Mobile' })), ['a', 'd'])
    assert.deepEqual(names(filterProjects(PROJECTS, { medium: 'Web', technologies: 'Next.JS' })), ['b', 'c'])
    assert.deepEqual(names(filterProjects(PROJECTS, { project_type: 'CLI', medium: 'Mobile', technologies: 'React Native' })), ['a'])
    assert.deepEqual(names(filterProjects(PROJECTS, { medium: 'Nope' })), [])
    // An unknown param filters nothing out (but still counts as a filter for Clear Filters).
    assert.deepEqual(names(filterProjects(PROJECTS, { foo: '1' })), ['a', 'b', 'c', 'd'])
  })

  it('count mediums over the projects shown, and technologies over the type and medium only', () => {
    const params = { medium: 'Mobile', technologies: 'SWR' }
    assert.deepEqual(mediumCounts(filterProjects(PROJECTS, params)), { Mobile: 1 })
    assert.deepEqual(technologyCounts(PROJECTS, params), { 'React Native': 2, SWR: 1 })
  })

  it('link each tag to the same URL next/link built from { pathname, query }', () => {
    assert.equal(filterHref({}, 'medium', 'Mobile'), '/projects?medium=Mobile')
    assert.equal(filterHref({}, 'technologies', 'React Native'), '/projects?technologies=React+Native')
    assert.equal(filterHref({ technologies: 'React Native' }, 'medium', 'Mobile'), '/projects?technologies=React+Native&medium=Mobile')
    assert.equal(filterHref({ medium: 'Web', technologies: 'SWR' }, 'medium', 'Mobile'), '/projects?medium=Mobile&technologies=SWR')
    // "All" removes the param; with nothing left it is plain /projects.
    assert.equal(filterHref({ medium: 'Web', technologies: 'SWR' }, 'medium', null), '/projects?technologies=SWR')
    assert.equal(filterHref({ medium: 'Web' }, 'medium', null), '/projects')
  })
})

describe('lib/projects', () => {
  it('links a project with a website and no body to the website, in a new tab', () => {
    assert.deepEqual(projectLink('a', 'https://example.com', false), { href: 'https://example.com', external: true })
    assert.deepEqual(projectLink('a', 'https://example.com', true), { href: '/projects/a', external: false })
    assert.deepEqual(projectLink('a', undefined, false), { href: '/projects/a', external: false })
    assert.equal(isNoContent('', false), false)
  })

  it('keeps the project types and tag titles the pages and /screen use', () => {
    assert.equal(ProjectType.Client, 'CLI')
    assert.equal(ProjectType.Personal, 'PER')
    assert.deepEqual(tagTitles([' Web ', null, 'Mobile']), ['Web', 'Mobile'])
  })
})

describe('Tag and TagFilter', () => {
  it('Tag with an href is a link to it; with only onClick, a # link', () => {
    assert.deepEqual(hrefs(renderToStaticMarkup(createElement(Tag, { label: 'SWR', count: 1, href: '/projects?technologies=SWR' }))), ['/projects?technologies=SWR'])
    assert.match(renderToStaticMarkup(createElement(Tag, { label: 'SWR', count: 1, onClick: () => {} })), /<a href="#"[^>]*>SWR\(1\)<\/a>/)
  })

  it('Tag without href or onClick is a plain label: a span with the tag look and no hover scale', () => {
    const markup = renderToStaticMarkup(createElement(Tag, { label: 'React Native' }))
    assert.match(markup, /^<span style="[^"]*">React Native<\/span>$/)
    assert.doesNotMatch(markup, /<a\b|href|transform|transition/)
    assert.match(markup, /background-color:var\(--background\);color:var\(--color-link\)/)
  })

  it('TagFilter links All and each tag through tagHref and marks the selected one', () => {
    const markup = renderToStaticMarkup(
      createElement(TagFilter, {
        title: 'Medium',
        tags: { Web: 3, Mobile: 2 },
        selected: 'Mobile',
        tagHref: (tag: string | null) => filterHref({ technologies: 'SWR' }, 'medium', tag),
      }),
    )
    assert.deepEqual(hrefs(markup), ['/projects?technologies=SWR', '/projects?technologies=SWR&medium=Web', '/projects?technologies=SWR&medium=Mobile'])
    assert.match(markup, /<h3[^>]*>Medium:<\/h3>/)
    assert.match(markup, /background-color:var\(--primary\)[^>]*>Mobile\(2\)</)
    assert.match(markup, /background-color:var\(--background\)[^>]*>All</)
  })
})

describe('ClearFiltersButton', () => {
  it('links to /projects and slides in 0.2s after it appears, as the old ClearFilters did', () => {
    const markup = renderToStaticMarkup(createElement(ClearFiltersButton, {}))
    assert.deepEqual(hrefs(markup), ['/projects'])
    assert.match(markup, /@keyframes ds-clear-filters-in\{from\{opacity:0;translate:0 -20px\}/)
    assert.match(markup, /animation:ds-clear-filters-in var\(--duration-base\) var\(--ease-out\) 200ms both/)
  })
})

describe('BackLink sticky="desktop"', () => {
  it('is sticky only from 1200px up, through a class (inline styles cannot hold a media query)', () => {
    const markup = renderToStaticMarkup(createElement(BackLink, { href: '/projects', sticky: 'desktop' }))
    assert.match(markup, /^<div class="ds-back-link-desktop-sticky" style="display:flex;align-items:center;padding-left:var\(--space-8\)">/)
    assert.match(markup, /@media \(min-width:1200px\)\{\.ds-back-link-desktop-sticky\{position:sticky;top:0;z-index:4;padding-top:var\(--space-8\)\}\}/)
    assert.deepEqual(hrefs(markup), ['/projects'])
  })

  it('stays sticky everywhere by default', () => {
    assert.match(renderToStaticMarkup(createElement(BackLink, {})), /^<div style="position:sticky;top:0;z-index:4;padding-top:var\(--space-8\)/)
  })
})

describe('the home page project previews', () => {
  const project = (key: string, external: boolean) => ({
    key,
    href: external ? `https://${key}.example.com` : `/projects/${key}`,
    external,
    name: `Project ${key}`,
    mediums: ['Web'],
    technologies: ['Next.JS'],
  })
  const render = (projects: ReturnType<typeof project>[]) =>
    renderToStaticMarkup(
      createElement(ProjectPreviewSection, {
        title: 'Recent (Client) Projects',
        projects,
        surface: 'paper',
        moreHref: '/projects?project_type=CLI',
        moreLabel: 'See More (Client) Projects',
      }),
    )

  it('renders a ProjectTile per project, then the "See More" button to the filtered list', () => {
    const markup = render([project('a', false), project('b', true)])
    assert.match(markup, /<h2[^>]*>Recent \(Client\) Projects<\/h2>/)
    assert.deepEqual(hrefs(markup), ['/projects/a', 'https://b.example.com', '/projects?project_type=CLI'])
    assert.match(markup, /<a href="https:\/\/b\.example\.com" target="_blank"/)
    assert.match(markup, /View project website/)
    assert.match(markup, /<a [^>]*href="\/projects\?project_type=CLI"[^>]*>See More \(Client\) Projects<\/a>/)
  })

  it('renders nothing without projects', () => {
    assert.equal(render([]), '')
  })

  it('are the client (white) and personal (mint) sections, with their old links and labels', () => {
    const client = read('app/components/PortfolioPreview/PortfolioPreview.tsx')
    const personal = read('app/components/PersonalPortfolioPreview/PersonalPortfolioPreview.tsx')
    assert.match(client, /surface="paper"\s+moreHref="\/projects\?project_type=CLI"\s+moreLabel="See More \(Client\) Projects"/)
    assert.match(personal, /surface="mint"\s+moreHref="\/projects\?project_type=PER"\s+moreLabel="See More \(Personal\) Projects"/)
  })
})

describe('the page code', () => {
  it('/projects uses PageTitle, ClearFiltersButton, TagFilter and ProjectCard', () => {
    const source = read('app/projects/__components/ProjectFilteration.tsx')
    for (const tag of ['<PageTitle>Portfolio</PageTitle>', '<ClearFiltersButton href="/projects" />', '<TagFilter', '<ProjectCard']) {
      assert.ok(source.includes(tag), tag)
    }
    assert.match(source, /Object\.keys\(params\)\.length > 0 && <ClearFiltersButton/)
  })

  it('a project page uses BackLink, PageTitle and Tag', () => {
    const source = read('app/projects/[slug]/page.tsx')
    for (const tag of ['<BackLink href="/projects" sticky="desktop" />', '<PageTitle>{title}</PageTitle>', '<Tag ']) {
      assert.ok(source.includes(tag), tag)
    }
  })

  it('a project page lists its mediums and technologies as plain labels, not links, as before REP-242', () => {
    const source = read('app/projects/[slug]/page.tsx')
    assert.equal(source.match(/<Tag key=\{name\} label=\{name\} \/>/g)?.length, 2)
    assert.doesNotMatch(source, /<Tag [^>]*href=/)
    assert.doesNotMatch(source, /filterHref/)
  })

  it('a project page shows each testimonial with the bigger, wide-screen portrait, as the home page does', () => {
    const source = read('app/projects/[slug]/page.tsx')
    assert.match(source, /<Testimonial testimonials=\{\[testimonial\]\} key=\{testimonial\.key\} wide \/>/)
  })

  const replaced = [
    'app/blog/[slug]/GoBackLink',
    'app/projects/ClearFilters.tsx',
    'app/projects/__components/Tags.tsx',
    'app/projects/__components/ProjectListingItem.tsx',
    'app/projects/__components/generateClassList.tsx',
    'app/components/CalculateReadTime',
    'app/components/PortfolioPreview/ProjectItem.tsx',
    'app/components/PortfolioPreview/ActionButton.tsx',
    'app/components/PortfolioPreview/PortfolioPreviewResult.tsx',
    'app/components/PortfolioPreview/tagTitles.ts',
    'app/components/PortfolioPreview/ProjectType.tsx',
    'app/components/PortfolioPreview/isNoContent.ts',
    'app/components/PersonalPortfolioPreview/PersonalPortfolioPreviewResult.tsx',
  ]

  it('the replaced components are gone', () => {
    for (const path of replaced) assert.ok(!existsSync(join(ROOT, path)), `${path} still exists`)
  })

  it('nothing imports them', () => {
    /** Every .ts/.tsx file under a directory. */
    const sources = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return sources(path)
        return /\.tsx?$/.test(name) ? [path] : []
      })
    const imports = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g
    const gone = ['GoBackLink', 'projects/ClearFilters', '__components/Tags', 'ProjectListingItem', 'generateClassList', 'CalculateReadTime', 'PortfolioPreview/ProjectItem', 'ActionButton', 'PortfolioPreviewResult', 'PortfolioPreview/tagTitles', 'PortfolioPreview/ProjectType', 'PortfolioPreview/isNoContent']
    for (const file of ['app', 'components', 'lib', 'test'].flatMap((dir) => sources(join(ROOT, dir)))) {
      for (const [, spec] of Array.from(readFileSync(file, 'utf8').matchAll(imports))) {
        for (const path of gone) assert.ok(!spec!.includes(path), `${relative(ROOT, file)} imports ${spec}`)
      }
    }
  })
})
