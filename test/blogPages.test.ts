/**
 * The blog pages after REP-242: /blog lists posts with PostCard, and a post page uses PageTitle,
 * PostMeta, TableOfContents, AuthorBio and RecommendedPostCard, with SiteImage for the hero, in
 * place of BlogListItem, OutlineGenerator, AuthorInfo and RecommendatedPost, which are gone. Nothing
 * here reads Sanity.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { AuthorBio } from '../components/design-system/content/AuthorBio.tsx'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

describe('AuthorBio', () => {
  const render = (props: Partial<Parameters<typeof AuthorBio>[0]>) =>
    renderToStaticMarkup(createElement(AuthorBio, { name: 'Josh Martin', jobTitle: 'Developer', ...props }))

  it('renders a rich-text bio as is, not inside a <p> (a <p> cannot hold its paragraphs)', () => {
    const bio = createElement('div', { className: 'bio' }, createElement('p', null, 'One.'), createElement('p', null, 'Two.'))
    const markup = render({ bio })
    assert.match(markup, /<div><div class="bio"><p>One\.<\/p><p>Two\.<\/p><\/div><\/div>/)
  })

  it('still renders a text bio as one paragraph', () => {
    assert.match(render({ bio: 'Hello, I am Josh.' }), /<p style="[^"]*">Hello, I am Josh\.<\/p>/)
  })

  it('opens the email link in a new tab, as the old author box did', () => {
    assert.match(render({ email: 'contact@example.com' }), /<a href="mailto:contact@example.com" target="_blank" rel="noopener noreferrer"[^>]*>contact@example.com<\/a>/)
  })

  it('is a mint light surface, so links in the bio are teal', () => {
    assert.match(render({}), /^<div data-surface="mint"/)
  })
})

describe('app/blog/page.tsx', () => {
  const page = read('app/blog/page.tsx')

  it('titles the page with PageTitle', () => {
    assert.match(page, /<PageTitle>Blog<\/PageTitle>/)
  })

  it('lists each post as a PostCard linking to /blog/<slug>', () => {
    assert.match(page, /<PostCard\s+key=\{post\._id\}\s+href=\{`\/blog\/\$\{post\.slug\}`\}/)
  })
})

describe('app/blog/[slug]/page.tsx', () => {
  const page = read('app/blog/[slug]/page.tsx')

  it('uses the design-system title, meta line, outline, author box and "read next" cards', () => {
    for (const tag of ['<PageTitle>{title}</PageTitle>', '<PostMeta', '<TableOfContents headings={content} collapsible followScroll />', '<AuthorBio', '<RecommendedPostCard']) {
      assert.ok(page.includes(tag), tag)
    }
  })

  it('links each recommended post to /blog/<slug>', () => {
    assert.match(page, /href=\{`\/blog\/\$\{recommended\.slug\}`\}/)
  })

  it('keeps the JSON-LD, the hero and the Disqus comments', () => {
    for (const tag of ['<JsonLd', '<HeaderGenerator', '<Comments']) assert.ok(page.includes(tag), tag)
  })
})

describe('HeaderGenerator', () => {
  it('draws the hero with SiteImage, not ShowImage', () => {
    const source = read('app/components/HeaderGenerator.tsx')
    assert.match(source, /<SiteImage /)
    assert.doesNotMatch(source, /ShowImage/)
  })
})

describe('the replaced blog components', () => {
  const removed = ['app/blog/_compoents/BlogListItem', 'app/blog/[slug]/AuthorInfo', 'app/components/RecommendatedPost']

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
        for (const path of ['BlogListItem', 'AuthorInfo', 'RecommendatedPost']) {
          assert.ok(!spec!.includes(path), `${relative(ROOT, file)} imports ${spec}`)
        }
      }
    }
  })
})
