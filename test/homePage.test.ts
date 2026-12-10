/**
 * The home page and the rest of the site after REP-242: ProfileIntro, ServiceItem, the design-system
 * Testimonial with ProgressBar, Button for the résumé, data-surface blocks in place of :nth-child
 * colors, SiteImage on /screen, Typewriter on /start-a-project, next/link for internal links in
 * Button and the cards, plain-label Tags on a project page, and no legacy color aliases. The old
 * files are gone. Nothing here reads Sanity.
 */
import './support/sanityEnv.ts'

import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'

import Link from 'next/link'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import Testimonial from '../app/components/Testimonial/Testimonial.tsx'
import type { TestimonialSummary } from '../app/components/Testimonial/lazyAsciiArt.ts'
import { parseAsciiArt } from '../app/components/Testimonial/asciiArt.ts'
import { toTestimonialSummaries, toTestimonialSummary, toTestimonialView, type TestimonialView } from '../app/components/Testimonial/testimonialView.ts'
import { PROJECT_QUERY, SCREEN_PROJECTS_QUERY, TESTIMONIAL_CARDS_QUERY, TESTIMONIALS_QUERY } from '../sanity/lib/queries.ts'
import type { TestimonialData } from '../sanity/lib/types.ts'
import { Services, type ServiceData } from '../app/components/Services/Services.tsx'
import ResumeSection from '../app/components/ResumeSection/ResumeSection.tsx'
import { Button, type ButtonProps } from '../components/design-system/actions/Button.tsx'
import { ProfileIntro } from '../components/design-system/content/ProfileIntro.tsx'
import { isInternalHref, SiteLink } from '../components/design-system/navigation/SiteLink.tsx'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const SUMMARY: TestimonialSummary = {
  key: 'testimonial-1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'Analyst @ Engine Co',
  relationship: 'client',
  link: 'https://example.com/ada',
  body: 'Josh made the numbers sing.',
  imageUrl: 'https://cdn.sanity.io/images/abc123/production/ada.jpg',
  imageAlt: 'Ada at her desk',
}

describe('SiteLink', () => {
  it('treats paths on the site as internal, but not other sites, mailto:, # or /design-system', () => {
    for (const href of ['/', '/projects?medium=Web', '/blog/a-post', '/start-a-project', '/design-systems']) {
      assert.equal(isInternalHref(href), true, href)
    }
    for (const href of ['https://example.com', '//example.com/x', 'mailto:a@b.c', '#', '', '/design-system', '/design-system#tokens', '/design-system/x']) {
      assert.equal(isInternalHref(href), false, href)
    }
  })

  it('is a next/link for an internal path, and a plain <a> for other sites or a new tab', () => {
    const element = (props: Parameters<typeof SiteLink>[0]) => SiteLink(props) as ReactElement
    assert.equal(element({ href: '/projects?project_type=CLI' }).type, Link)
    assert.equal(element({ href: '/blog/x', target: '_self' }).type, Link)
    assert.equal(element({ href: '/resume', target: '_blank' }).type, 'a')
    assert.equal(element({ href: 'https://example.com' }).type, 'a')
    assert.equal(element({ href: '/design-system' }).type, 'a')
  })

  it('is what Button, PostCard and ProjectTile render their links with', () => {
    for (const file of ['actions/Button.tsx', 'cards/PostCard.tsx', 'cards/ProjectTile.tsx']) {
      const source = read(`components/design-system/${file}`)
      assert.match(source, /import \{ SiteLink \} from '\.\.\/navigation\/SiteLink\.tsx'/, file)
      assert.match(source, /<SiteLink\b/, file)
      assert.doesNotMatch(source, /<a\s+(href|\{)/, file)
    }
  })

  it('keeps Button’s target and rel on a new-tab link', () => {
    assert.match(
      renderToStaticMarkup(createElement(Button, { href: '/resume', target: '_blank', rel: 'noopener noreferrer', children: 'Go' } as ButtonProps)),
      /^<a href="\/resume" target="_blank" rel="noopener noreferrer"/,
    )
  })
})

describe('the home page sections', () => {
  it('render the résumé button to /resume in a new tab, on white', () => {
    const markup = renderToStaticMarkup(createElement(ResumeSection))
    assert.match(markup, /^<div class="container" data-surface="paper"><h2>Want the Full Story\?<\/h2>/)
    assert.match(markup, /<a href="\/resume" target="_blank" rel="noopener noreferrer"[^>]*>View \/ Download Resume<\/a>/)
  })

  it('render each service as a ServiceItem on mint, linking to its examples, the image switching sides', () => {
    const service = (id: string, link: string | null): ServiceData =>
      ({ _id: id, title: `Service ${id}`, description: null, image: null, link, linkText: `Checkout examples of ${id}` }) as unknown as ServiceData
    const markup = renderToStaticMarkup(createElement(Services, { services: [service('Web', '/projects?medium=Web'), null, service('Mobile', 'https://cjoshmartin.com/projects?medium=Mobile'), service('Plain', null)] }))
    assert.match(markup, /^<div data-surface="mint"[^>]*><h2>Services<\/h2>/)
    assert.match(markup, /<a href="\/projects\?medium=Web"[^>]*><div[^>]*flex-direction:row;[\s\S]*?Checkout examples of Web/)
    assert.match(markup, /<a href="https:\/\/cjoshmartin\.com\/projects\?medium=Mobile"[^>]*><div[^>]*flex-direction:row-reverse;/)
    // No link: no link line.
    assert.ok(!markup.includes('Checkout examples of Plain'), markup)
    assert.equal(markup.match(/<a\b/g)?.length, 2)
  })

  it('put the intro in ProfileIntro: the links, the photo at its aspect ratio, 35rem tall from 1200px up and 325px below', () => {
    const markup = renderToStaticMarkup(
      createElement(ProfileIntro, {
        firstName: 'Josh', lastName: 'Martin', jobTitle: 'Developer', location: 'Chicago',
        email: 'contact@cjoshmartin.com', github: 'http://github.com/cjoshmartin',
        image: 'https://cdn.sanity.io/images/abc123/production/josh.jpg', imageAlt: 'Josh', imageWidth: 1000, imageHeight: 1500,
      }),
    )
    assert.match(markup, /href="mailto:contact@cjoshmartin\.com" target="_blank"/)
    assert.match(markup, /href="http:\/\/github\.com\/cjoshmartin" target="_blank"/)
    assert.match(markup, /aria-label="Josh" style="[^"]*width:auto;height:var\(--ds-profile-photo-height\)[^"]*max-width:min\(380px, 100%\);aspect-ratio:0\.6666/)
    assert.match(markup, /\.ds-profile-intro\{--ds-profile-photo-height:325px\}@media \(min-width:1200px\)\{\.ds-profile-intro\{--ds-profile-photo-height:35rem\}\}/)
  })

  it('set their own mint or white blocks with data-surface instead of :nth-child', () => {
    const css = strip(read('app/page.module.css'))
    assert.doesNotMatch(css, /nth-child|background-color/)
    const page = read('app/page.tsx')
    assert.match(page, /<div data-surface="mint" style=\{\{ width: '100%' \}\}>\s*<ProfileIntro/)
    assert.match(page, /<Testimonial\s+title="What People Have To Say,"\s+testimonials=\{testimonials\}\s+surface="paper"\s+wide\s*\/>/)
    assert.match(read('app/components/PortfolioPreview/ProjectPreviewSection.tsx'), /data-surface=\{surface\}/)
    // The order of the blocks: mint, white, mint, white, mint, white.
    const order = ['<ProfileIntro', '<Testimonial', '<Services', '<PortfolioPreview', '<PersonalPortfolioPreview', '<ResumeSection']
    const at = order.map((tag) => page.indexOf(tag))
    assert.ok(at.every((i, n) => i > 0 && (n === 0 || i > at[n - 1]!)), String(at))
  })

  it('pass ProfileIntro the bio as RichText, the author’s email (or the default) and GitHub without stega', () => {
    const page = read('app/page.tsx')
    assert.match(page, /email=\{stegaClean\(author\?\.email\) \?\? 'contact@cjoshmartin\.com'\}/)
    assert.match(page, /github=\{stegaClean\(author\?\.github\) \?\? undefined\}/)
    assert.match(page, /bio=\{<RichText value=\{bio\} \/>\}/)
  })
})

describe('the site Testimonial (design-system card + ProgressBar)', () => {
  const render = (props: Partial<Parameters<typeof Testimonial>[0]> = {}) =>
    renderToStaticMarkup(createElement(Testimonial, { testimonials: [SUMMARY], ...props }))

  it('renders "Name // Role @ Company // Client" above the quote, with the dithered photo and its alt text', () => {
    const markup = render()
    assert.match(markup, /<a href="https:\/\/example\.com\/ada" target="_blank" rel="noopener noreferrer">Ada Lovelace<\/a><\/h3><h3[^>]*>\/\/<\/h3><h3[^>]*>Analyst @ Engine Co<\/h3><h3[^>]*>\/\/<\/h3><h3[^>]*text-transform:capitalize[^>]*>client<\/h3>/)
    assert.ok(markup.includes('Josh made the numbers sing.'))
    assert.match(markup, /role="img" aria-label="Ada at her desk"/)
    assert.match(markup, /data-surface="paper"/)
  })

  it('shows a 20-second progress bar only when there is more than one to rotate', () => {
    assert.doesNotMatch(render(), /ds-progress/)
    assert.match(render({ testimonials: [SUMMARY, { ...SUMMARY, key: 'testimonial-2', firstName: 'Bea' }] }), /@keyframes ds-progress-20\{/)
  })

  it('draws the bar in black on the home page\u2019s white block and in mint on black', () => {
    const two = [SUMMARY, { ...SUMMARY, key: 'testimonial-2', firstName: 'Bea' }]
    assert.match(render({ testimonials: two, surface: 'paper' }), /border:1px solid var\(--black\)/)
    assert.match(render({ testimonials: two }), /border:1px solid var\(--mint\)/)
  })

  it('draws the bar flat (no glow) on the white block, and glowing on black', () => {
    const two = [SUMMARY, { ...SUMMARY, key: 'testimonial-2', firstName: 'Bea' }]
    assert.doesNotMatch(render({ testimonials: two, surface: 'paper' }), /style="[^"]*box-shadow/)
    assert.match(render({ testimonials: two }), /border:1px solid var\(--mint\);box-shadow:0 0 6px var\(--mint\)/)
  })

  it('keeps the heading outside the rotating card, on the section’s surface', () => {
    const markup = render({ title: 'What People Have To Say,', surface: 'paper' })
    // (React puts a <link rel="preload"> for the photo first.)
    assert.match(markup, /<div data-surface="paper" style="width:100%"><div[^>]*><h2[^>]*><span style="display:inline-block">What People Have To Say,<\/span><\/h2><\/div><div style="opacity:0/)
  })

  it('hides the portrait and the job title on /screen', () => {
    const markup = render({ shouldHideImage: true })
    assert.doesNotMatch(markup, /Analyst|role="img"|cdn\.sanity\.io|_next\/image/)
    assert.match(markup, /Ada Lovelace<\/a><\/h3><h3[^>]*>\/\/<\/h3><h3[^>]*>client<\/h3>/)
  })

  it('lines the portrait up under the heading on the home page (wide, with a title), measured in the browser', () => {
    const source = read('app/components/Testimonial/Testimonial.tsx')
    assert.match(source, /const alignUnderTitle = wide && !!title && !shouldHideImage;/)
    assert.match(source, /setHeadingCenter\(Math\.round\(b\.left \+ b\.width \/ 2 - a\.left\)\)/)
    assert.match(source, /portraitCenter=\{alignUnderTitle && headingCenter != null \? headingCenter \+ "px" : undefined\}/)
  })

  it('renders nothing without a testimonial', () => {
    assert.equal(render({ testimonials: [] }), '')
  })
})

describe('no ASCII portraits in the page (REP-255)', () => {
  const ART_MARKUP = '<span><span style="color: #373737">:</span><br/><span style="color: #dad3dc">&amp;</span></span>'
  const parsed = parseAsciiArt(ART_MARKUP)
  assert.ok(parsed.ok)
  const view: TestimonialView = { ...SUMMARY, asciiArt: parsed.art }

  it('the card never draws the art, even when it is handed a view with it', () => {
    const markup = renderToStaticMarkup(createElement(Testimonial, { testimonials: [view, view] }))
    assert.doesNotMatch(markup, /#373737|#dad3dc/)
  })

  /** A testimonial as Sanity returns it, with stored art (valid generator markup unless given). */
  const stored = (asciiArt: string | null = ART_MARKUP): NonNullable<TestimonialData> => ({
    _id: 'testimonial-1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    jobTitle: 'Analyst @ Engine Co',
    relationship: 'client',
    link: 'https://example.com/ada',
    body: null,
    image: null,
    asciiArt,
  })

  it('the pages fetch testimonials without the art: their queries leave it out', () => {
    for (const [name, query] of Object.entries({ TESTIMONIAL_CARDS_QUERY, PROJECT_QUERY, SCREEN_PROJECTS_QUERY })) {
      assert.match(query, /firstName/, name)
      assert.doesNotMatch(query, /asciiArt/, name)
    }
  })

  it('/api/testimonials still serves the art (other sites read it)', () => {
    assert.match(TESTIMONIALS_QUERY, /asciiArt/)
    assert.match(read('app/api/testimonials/route.ts'), /query: TESTIMONIALS_QUERY/)
    assert.deepEqual(toTestimonialView(stored()).asciiArt, parsed.art)
  })

  it('a summary has no art and does not parse it, even when the data has some', (t) => {
    const errors = t.mock.method(console, 'error', () => {})
    for (const testimonial of [stored(), stored('not generator markup')]) {
      const summary = toTestimonialSummary(testimonial)
      assert.ok(!('asciiArt' in summary))
      assert.ok(!JSON.stringify(summary).includes('#373737'))
    }
    assert.deepEqual(toTestimonialSummaries([stored(), null]).map((s) => s.key), ['testimonial-1'])
    // Parsing bad markup logs an error; a summary never parses, so nothing is logged.
    assert.equal(errors.mock.callCount(), 0)
  })

  it('every page builds summaries for the client component, from the queries without art', () => {
    const home = read('app/page.tsx')
    assert.match(home, /sanityFetch\(\{ query: TESTIMONIAL_CARDS_QUERY \}\)/)
    assert.match(home, /const testimonials = toTestimonialSummaries\(allTestimonials\)/)
    assert.match(read('app/projects/[slug]/page.tsx'), /const testimonials = toTestimonialSummaries\(project\.testimonials\);/)
    assert.match(read('app/screen/page.tsx'), /testimonial: project\.testimonial \? toTestimonialSummary\(project\.testimonial\) : undefined/)
  })
})

describe('/start-a-project and /screen', () => {
  it('/start-a-project types its intro with Typewriter on a white block, and keeps the HubSpot form as it was', () => {
    const page = read('app/start-a-project/page.tsx')
    assert.match(page, /<div className=\{styles\.introSection\} data-surface="paper">/)
    assert.ok(page.includes('<Typewriter text="Lets gather a little info about your project so we can better help you and get this process started!" />'))
    assert.doesNotMatch(page, /typeit/i)
    assert.doesNotMatch(read('package.json'), /typeit/)
    const form = read('app/components/HubSpotForm/HubSpotForm.tsx')
    for (const line of ["script.src = 'https://js.hsforms.net/forms/v2.js';", "portalId: '45354979',", "formId: '99285fb1-d9d6-432f-a1ca-84b976bf37ed',", "target: '#hubspotForm'"]) {
      assert.ok(form.includes(line), line)
    }
  })

  it('/screen draws the project image with SiteImage', () => {
    const source = read('app/screen/__compoents/ProjectShower.tsx')
    assert.match(source, /<SiteImage\b/)
    assert.doesNotMatch(source, /ShowImage/)
  })
})

describe('the legacy color aliases', () => {
  const aliases = ['--primary-color', '--secondary-color', '--third-color', '--font-color', '--cursor-color', '--visted-link-color']

  it('are gone from app/globals.css', () => {
    const globals = strip(read('app/globals.css'))
    for (const alias of aliases) assert.ok(!globals.includes(alias), alias)
  })

  it('are used nowhere in the site’s code', () => {
    const sources = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return sources(path)
        return /\.(tsx?|css)$/.test(name) ? [path] : []
      })
    for (const file of ['app', 'lib', 'components'].flatMap((dir) => sources(join(ROOT, dir)))) {
      // The token map lists them as removed.
      if (file.endsWith('tokenMap.ts')) continue
      const source = readFileSync(file, 'utf8')
      for (const alias of aliases) assert.ok(!source.includes(`var(${alias})`), `${relative(ROOT, file)} uses ${alias}`)
    }
  })
})

describe('the replaced files', () => {
  const replaced = [
    'app/components/intro',
    'app/components/LoadingImage',
    'app/components/TestimonialProgress',
    'app/components/Services/service.module.css',
    'app/blog/_compoents/ShowImage',
    'components/ui/button.tsx',
  ]

  it('are gone', () => {
    for (const path of replaced) assert.ok(!existsSync(join(ROOT, path)), `${path} still exists`)
  })

  it('are imported by nothing', () => {
    const sources = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : sources(path)
        return /\.tsx?$/.test(name) ? [path] : []
      })
    const imports = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g
    const gone = ['components/intro', 'DesktopIntro', 'LoadingImage', 'TestimonialProgress', 'service.module.css', 'ShowImage', 'components/ui/button', 'typeit']
    for (const file of ['app', 'components', 'lib', 'test', 'studio/components', 'studio/lib'].flatMap((dir) => sources(join(ROOT, dir)))) {
      for (const [, spec] of Array.from(readFileSync(file, 'utf8').matchAll(imports))) {
        for (const path of gone) assert.ok(!spec!.includes(path), `${relative(ROOT, file)} imports ${spec}`)
      }
    }
  })
})
