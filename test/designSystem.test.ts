/**
 * The /design-system page (REP-273): the token map covers every token, every component has a TSX
 * port and a demo, the tokens apply site-wide, the page is hidden, the site's nav and
 * footer stay off it, and a demo with no Sanity document shows a note. Nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { designSystemMetadata, DESIGN_SYSTEM_PAGE } from '../app/design-system/metadata.ts'
import { CardsDemo } from '../app/design-system/sections/CardsDemo.tsx'
import { TestimonialDemo } from '../app/design-system/sections/TestimonialDemo.tsx'
import { TokenMap } from '../app/design-system/sections/TokenMap.tsx'
import {
  FULL_MEDIA_MAX_HEIGHT,
  fullMediaMaxWidth,
  isPortrait,
  mediaWrapHeight,
  PORTRAIT_MEDIA_WIDTH,
  shouldStack,
  SIDE_MEDIA_MAX_HEIGHT,
  sideMediaPixels,
  sideMediaWidth,
  STACK_MIN_COLUMN_WIDTH,
} from '../components/design-system/content/mediaHeight.ts'
import { sameOriginImageUrl } from '../components/design-system/media/imageSrc.ts'
import { mappedTokens, TOKEN_MAP } from '../components/design-system/tokenMap.ts'
import { isStandalonePage, showsSiteFooter, showsSiteNav, siteNavLinks } from '../lib/siteChrome.ts'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** Custom properties declared (not just used) in a stylesheet. */
function declaredTokens(css: string): Set<string> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return new Set(Array.from(withoutComments.matchAll(/(--[a-z0-9-]+)\s*:/g), ([, name]) => name!))
}

describe('the token map', () => {
  const declared = declaredTokens(read('components/design-system/tokens.css'))
  const mapped = mappedTokens()

  it('has a row for every token declared in tokens.css', () => {
    const missing = Array.from(declared).filter((token) => !mapped.has(token))
    assert.deepEqual(missing, [])
    assert.ok(declared.size > 100, `only ${declared.size} tokens found in tokens.css`)
  })

  it('has no row for a token tokens.css does not declare', () => {
    assert.deepEqual(
      Array.from(mapped).filter((token) => !declared.has(token)),
      [],
    )
  })

  it('gives every row a value and what it replaces', () => {
    for (const row of TOKEN_MAP.flatMap((group) => group.rows)) {
      assert.ok(row.value.trim() && row.replaces.trim(), `row ${row.label ?? row.tokens.join(', ')} is incomplete`)
    }
  })
})

describe('the tokens', () => {
  const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
  const tokens = strip(read('components/design-system/tokens.css'))
  const globals = strip(read('app/globals.css'))

  it('apply to the whole site: tokens.css declares them on :root and app/globals.css imports it (REP-242)', () => {
    assert.match(tokens, /^:root \{[^}]*--mint: #85ffa7;/m)
    assert.match(globals, /@import "\.\.\/components\/design-system\/tokens\.css";/)
    assert.doesNotMatch(tokens, /data-design-system/)
  })

  it('leave app/globals.css no palette, radius or heading sizes of its own: its variables only alias tokens', () => {
    const declared = Array.from(globals.matchAll(/(--[\w-]+):\s*([^;]+);/g), ([, name, value]) => [name!, value!.trim()] as const)
      // The `desktop:` breakpoint and @theme inline's Tailwind mappings (--color-*, --radius-*) point Tailwind at the tokens.
      .filter(([name, value]) => name !== '--breakpoint-desktop' && !(/^--(color|radius)-/.test(name) && /var\(--|calc\(var\(--radius\)/.test(value)))
    for (const [name, value] of declared) assert.match(value, /^var\(--[\w-]+\)$/, `${name}: ${value} is not an alias of a token`)
    assert.doesNotMatch(globals, /(^|\})\s*h[1-6]\s*\{/, 'heading sizes come from tokens.css')
  })

  it('set the element defaults in @layer base, so Tailwind utility classes still override them', () => {
    const base = tokens.slice(tokens.indexOf('@layer base'))
    for (const rule of [/body \{/, /:is\(h1, h2, h3\) \{ font-family: var\(--font-display\)/, /a \{ color: var\(--color-link\)/]) assert.match(base, rule)
  })

  it('resolve their fonts: app/layout.tsx puts both font variables on <html>, where the tokens are', () => {
    assert.match(read('app/layout.tsx'), /<html [^>]*className=\{`\$\{inter\.variable\} \$\{silkscreen\.variable\}`\}/)
  })
})

describe('the components', () => {
  const manifest = JSON.parse(read('docs/design-system/components.json')) as {
    components: { name: string; group: string; path: string; docs: string; exports: string[] }[]
  }
  const sectionsDir = join(ROOT, 'app/design-system/sections')
  const demos = readdirSync(sectionsDir)
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => readFileSync(join(sectionsDir, file), 'utf8'))
    .join('\n')

  it('lists every component of the export, plus PixelIcon and ImageCarousel', () => {
    assert.equal(manifest.components.length, 35)
  })

  for (const component of manifest.components) {
    it(`${component.name} has a TSX port that exports it, prompt notes, and a demo on the page`, () => {
      assert.equal(component.path, `components/design-system/${component.group}/${component.name}.tsx`)
      const source = read(component.path)
      for (const name of component.exports) {
        assert.match(source, new RegExp(`export (function|const) ${name}\\b`), `${component.path} does not export ${name}`)
      }
      assert.ok(read(component.docs).trim(), `${component.docs} is empty`)
      // Components (capitalized exports) are rendered by a demo; helpers like shortUrl are not.
      for (const name of component.exports.filter((name) => /^[A-Z]/.test(name))) {
        assert.match(demos, new RegExp(`<${name}[\\s/>]`), `no demo renders <${name}>`)
      }
    })
  }
})

describe('a demo with no matching Sanity document', () => {
  it('shows a one-line note in place of the testimonial', () => {
    const markup = renderToStaticMarkup(createElement(TestimonialDemo, { testimonial: null }))
    assert.match(markup, /data-empty-note/)
    assert.match(markup, /No testimonial with a photo in Sanity\./)
  })

  it('shows a note for each card with no document, and no card', () => {
    const markup = renderToStaticMarkup(
      createElement(CardsDemo, { post: null, clientProject: null, personalProject: null, tiles: [], service: null }),
    )
    for (const note of ['No blog post in Sanity.', 'No client project in Sanity.', 'No personal project in Sanity.', 'No project in Sanity.', 'No service in Sanity.']) {
      assert.ok(markup.includes(note), `missing note: ${note}`)
    }
    assert.doesNotMatch(markup, /Read More/)
  })

  it('shows the demo, and no note, when there is a document', () => {
    const markup = renderToStaticMarkup(
      createElement(TestimonialDemo, {
        testimonial: {
          source: { title: 'Ada Lovelace', href: '/' },
          firstName: 'Ada',
          lastName: 'Lovelace',
          jobTitle: 'Analyst',
          relationship: 'Client',
          body: 'A fine engine.',
          image: { url: 'https://cdn.sanity.io/images/p/d/a.jpg', alt: 'Ada Lovelace' },
        },
      }),
    )
    assert.doesNotMatch(markup, /data-empty-note/)
    assert.match(markup, /A fine engine\./)
    assert.ok(markup.includes('Ada Lovelace'))
  })
})

describe('the ModelViewer demos', () => {
  // The stlModel block's scale field (30 on the Mazda Key Holder) is a leftover the site's own
  // viewer ignores. ModelViewer applies its scale after fitting the model, so passing it blows
  // the model up past the screen and the viewer shows nothing.
  it("don't pass Sanity's stlModel scale to ModelViewer", () => {
    const files = [
      ...readdirSync(join(ROOT, 'app/design-system'), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.tsx'))
        .map((file) => join('app/design-system', file)),
      'components/design-system/content/RichText.tsx',
    ]
    const usages = files.flatMap((file) => Array.from(read(file).matchAll(/<ModelViewer\b[^>]*>/g), ([tag]) => ({ file, tag })))
    assert.ok(usages.length >= 3, 'expected the two media demos and the RichText block')
    for (const { file, tag } of usages) assert.doesNotMatch(tag, /\bscale=/, file)
  })

  // The wireframe lost lines (the 3D blog post's key holder had broken outlines and bare rounded
  // parts): edges are drawn from 10°, and the black body behind them is pushed back far enough
  // not to cover them. Checked by eye in a browser; WebGL doesn't run under node --test.
  it('draws edges from 10° and keeps the black body behind them', () => {
    const source = read('components/design-system/media/ModelViewer.tsx')
    assert.match(source, /const CREASE_ANGLE = 10;/)
    assert.match(source, /new THREE\.EdgesGeometry\(geom, CREASE_ANGLE\)/)
    assert.match(source, /polygonOffsetFactor: 4, polygonOffsetUnits: 4/)
  })

  // With a 0.1–100000 depth range, lines on faces seen almost edge-on (the key holder at 180° and
  // 352°) broke into dots: the depth buffer couldn't tell them from the black body behind them.
  // "[pause]" while the model turned read as "paused": the label shows the state instead.
  it('labels the spin toggle with its state, not the action', () => {
    const source = read('components/design-system/media/ModelViewer.tsx')
    assert.match(source, /\[\{spinning \? "spinning" : "paused"\}\]<\/button>/)
    assert.match(source, /title=\{spinning \? "Pause the spin" : "Spin the model"\}/)
  })

  it('fits the camera depth range around the model', () => {
    const source = read('components/design-system/media/ModelViewer.tsx')
    assert.match(source, /camera\.near = Math\.max\(distance - 2 \* radius, distance \/ 100\);/)
    assert.match(source, /camera\.far = distance \+ 2 \* radius;/)
  })
})

describe('the page is hidden', () => {
  const site = { name: "Josh Martin's Website", description: 'The work of Josh Martin.', sections: { blogPost: 'Blog', project: 'Projects' } }

  it('asks search engines not to index it', () => {
    const metadata = designSystemMetadata(site)
    assert.deepEqual(metadata.robots, { index: false, follow: true })
    assert.equal(metadata.title, "Design system - Josh Martin's Website")
    assert.equal(metadata.description, DESIGN_SYSTEM_PAGE.description)
  })

  it('is disallowed in robots.txt', () => {
    const lines = read('public/robots.txt').split('\n').map((line) => line.trim())
    assert.ok(lines.includes('Disallow: /design-system'))
  })

  it('is not in the sitemap or the nav', () => {
    assert.doesNotMatch(read('app/sitemap.ts'), /design-system/)
    assert.ok(siteNavLinks('/').every((link) => !link.href.startsWith('/design-system')))
    assert.doesNotMatch(read('components/design-system/navigation/SiteHeader.tsx'), /\/design-system/)
  })
})

describe("the site's nav and footer", () => {
  it('do not render on /design-system or under it', () => {
    for (const path of ['/design-system', '/design-system/', '/design-system/tokens']) {
      assert.equal(isStandalonePage(path), true, path)
      assert.equal(showsSiteNav(path), false, path)
      assert.equal(showsSiteFooter(path), false, path)
    }
  })

  it('still render on other pages', () => {
    for (const path of ['/', '/blog', '/blog/a-post', '/projects', '/design-systems', '/design']) {
      assert.equal(showsSiteNav(path), true, path)
      assert.equal(showsSiteFooter(path), true, path)
    }
  })

  it('keep the /screen kiosk rule: no nav, but the footer', () => {
    assert.equal(showsSiteNav('/screen'), false)
    assert.equal(showsSiteFooter('/screen'), true)
  })
})

describe('sameOriginImageUrl', () => {
  it('serves Sanity and Unsplash images through the site’s image optimizer', () => {
    const src = 'https://cdn.sanity.io/images/j3vdh6ti/production/abc-800x600.jpg?w=1080&h=810&fit=crop'
    assert.equal(sameOriginImageUrl(src), `/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`)
    assert.equal(
      sameOriginImageUrl('https://images.unsplash.com/photo-1?w=1170', 700),
      `/_next/image?url=${encodeURIComponent('https://images.unsplash.com/photo-1?w=1170')}&w=750&q=75`,
    )
  })

  it('rounds up to an allowed width, at most 3840', () => {
    const src = 'https://cdn.sanity.io/images/p/d/a.jpg'
    assert.match(sameOriginImageUrl(src, 1), /&w=640&/)
    assert.match(sameOriginImageUrl(src, 5000), /&w=3840&/)
  })

  it('leaves other URLs as they are', () => {
    for (const src of ['/local.jpg', 'data:image/png;base64,AAAA', 'https://example.com/a.jpg']) {
      assert.equal(sameOriginImageUrl(src), src)
    }
  })
})

describe('MediaWrap media height', () => {
  // The NextMe 2.0 video is an iPhone recording: 886 × 1920.
  const phone = 1920 / 886

  it('gives a video beside text its own aspect ratio, so the whole frame shows', () => {
    assert.equal(mediaWrapHeight({ kind: 'video', align: 'right', width: 302, mediaHeight: 220, aspect: phone }), 654)
    assert.equal(mediaWrapHeight({ kind: 'video', align: 'left', width: 300, mediaHeight: 220, aspect: 9 / 16 }), 169)
  })

  it('keeps mediaHeight until the video size is known', () => {
    assert.equal(mediaWrapHeight({ kind: 'video', align: 'right', width: 302, mediaHeight: 220 }), 220)
    assert.equal(mediaWrapHeight({ kind: 'video', align: 'right', width: 302, mediaHeight: 220, aspect: Number.NaN }), 220)
  })

  it('keeps mediaHeight for full-width videos and for images', () => {
    assert.equal(mediaWrapHeight({ kind: 'video', align: 'full', width: 720, mediaHeight: 300, aspect: phone }), 300)
    assert.equal(mediaWrapHeight({ kind: 'image', align: 'right', width: 302, mediaHeight: 220, aspect: phone }), 220)
  })
})

describe('the token map color swatches', () => {
  const markup = renderToStaticMarkup(createElement(TokenMap))
  // Each table, as [title, its HTML].
  const tables = TOKEN_MAP.map((group, i) => [group.title, markup.split('<table')[i + 1]!.split('</table>')[0]!] as const)
  const rows = (html: string) => html.split('<tr').slice(2)
  const swatches = (row: string) => Array.from(row.matchAll(/data-swatch="([^"]+)"/g), ([, color]) => color!.replace(/&#x27;/g, "'"))

  it('puts a swatch first in every row of the Colors table, in that row’s color', () => {
    const [, colors] = tables.find(([title]) => title === 'Colors')!
    const group = TOKEN_MAP.find((g) => g.title === 'Colors')!
    assert.equal(rows(colors).length, group.rows.length)
    rows(colors).forEach((row, i) => {
      const tokens = group.rows[i]!.tokens
      assert.ok(row.indexOf('data-swatch') < row.indexOf('<code'), 'swatch is the first column')
      assert.ok(swatches(row).length > 0, `row ${tokens.join(', ') || group.rows[i]!.label}`)
      if (tokens.length > 0) assert.equal(swatches(row)[0], `var(${tokens[0]})`)
    })
    assert.match(colors, /data-swatch="var\(--mint\)"/)
    assert.match(colors, /color-mix\(in srgb, var\(--background\) 85%, transparent\)/)
  })

  it('shows one swatch per chart color', () => {
    const [, colors] = tables.find(([title]) => title === 'Colors')!
    const chart = rows(colors).find((row) => row.includes('data-tokens="--chart-1'))!
    assert.deepEqual(swatches(chart), ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'])
  })

  it('adds no swatch column to the other tables', () => {
    for (const [title, html] of tables) if (title !== 'Colors') assert.doesNotMatch(html, /data-swatch/, title)
  })
})

describe('the token map type previews', () => {
  const markup = renderToStaticMarkup(createElement(TokenMap))
  const tables = TOKEN_MAP.map((group, i) => [group, markup.split('<table')[i + 1]!.split('</table>')[0]!] as const)
  const [typeGroup, type] = tables.find(([group]) => group.title === 'Type')!
  const rows = (html: string) => html.split('<tr').slice(2)
  // Each preview sample in a row, as [token, its style attribute].
  const samples = (row: string) =>
    Array.from(row.matchAll(/data-preview="[^"]+" data-preview-token="([^"]+)" style="([^"]+)"/g), ([, token, style]) => [token!, style!] as const)

  it('ends every row of the Type table with a preview that applies the row’s property through its token', () => {
    assert.match(type, /<th[^>]*>Preview<\/th><\/tr>/, 'Preview is the last header')
    assert.equal(rows(type).length, typeGroup.rows.length)
    rows(type).forEach((row, i) => {
      const tokens = typeGroup.rows[i]!.tokens
      assert.ok(row.lastIndexOf('data-preview') > row.lastIndexOf('<code'), `preview after the token, ${tokens[0]}`)
      for (const [token, style] of samples(row)) assert.ok(style.includes(`var(${token})`), `${token} in ${style}`)
    })
    const style = (token: string) => samples(type).find(([t]) => t === token)![1]
    assert.match(style('--font-display'), /font-family:var\(--font-display\)/)
    assert.match(style('--text-h1'), /font-size:var\(--text-h1\)/)
    assert.match(style('--leading-body'), /line-height:var\(--leading-body\)/)
  })

  it('shows one labeled sample per token on the weight and scale rows', () => {
    const scale = rows(type).find((row) => row.includes('data-tokens="--text-12'))!
    assert.deepEqual(samples(scale).map(([token]) => token), typeGroup.rows.find((r) => r.label === '--text-12 … --text-60')!.tokens)
    assert.match(scale, /font-size:var\(--text-60\)/)
    const weights = rows(type).find((row) => row.includes('data-tokens="--font-weight-light'))!
    assert.equal(samples(weights).length, 5)
    assert.match(weights, /font-weight:var\(--font-weight-bold\)[^>]*>Aa<\/span><span[^>]*>bold</)
  })

  it('adds no preview column to the tables without previews', () => {
    for (const [group, html] of tables) if (!group.previews) assert.doesNotMatch(html, /data-preview|>Preview</, group.title)
    assert.deepEqual(TOKEN_MAP.filter((group) => !group.previews).map((group) => group.title), ['Colors', 'Code'])
  })
})

describe('the token map code example', () => {
  const markup = renderToStaticMarkup(createElement(TokenMap))
  const examples = markup.split('data-token-example=""').slice(1)

  it('follows the Code table with one example code block that uses every --code-* color', () => {
    assert.equal(examples.length, 1)
    const before = markup.slice(0, markup.indexOf('data-token-example'))
    assert.ok(before.lastIndexOf('<table') > before.lastIndexOf('>Code<'), 'right after the Code table')
    const tokens = TOKEN_MAP.find((group) => group.title === 'Code')!.rows.flatMap((row) => row.tokens)
    const example = examples[0]!.split('</pre>')[0]!
    for (const token of tokens) assert.ok(example.includes(`var(${token})`), token)
  })
})

describe('the token map spacing, radius and layout previews', () => {
  const markup = renderToStaticMarkup(createElement(TokenMap))
  const index = TOKEN_MAP.findIndex((group) => group.title === 'Spacing, radius, layout')
  const group = TOKEN_MAP[index]!
  const html = markup.split('<table')[index + 1]!.split('</table>')[0]!
  const rows = html.split('<tr').slice(2)
  const preview = (row: string) => row.match(/data-preview="([^"]+)" data-preview-token="([^"]+)" style="([^"]+)"/)

  it('ends every row with a drawing that uses the row’s token', () => {
    assert.match(html, /<th[^>]*>Preview<\/th><\/tr>/, 'Preview is the last header')
    assert.equal(rows.length, group.rows.length)
    rows.forEach((row, i) => {
      const token = group.rows[i]!.tokens[0]!
      const found = preview(row)
      assert.ok(found, token)
      assert.equal(found[2], token)
      assert.ok(found[3]!.includes(`var(${token})`), `${token} in ${found[3]}`)
    })
  })

  it('draws each kind of token with the property it sets', () => {
    const style = (token: string) => preview(rows.find((row) => row.includes(`data-tokens="${token}"`))!)![3]!
    assert.match(style('--space-4'), /width:var\(--space-4\)/)
    assert.match(style('--radius-photo'), /border-radius:var\(--radius-photo\)/)
    assert.match(style('--border-frame'), /border-width:var\(--border-frame\)/)
    assert.match(style('--border-ascii'), /border-width:var\(--border-ascii\)/)
    assert.match(style('--content-max'), /width:calc\(var\(--content-max\) \/ 10\)/)
    assert.match(style('--breakpoint-desktop'), /left:calc\(var\(--breakpoint-desktop\) \/ 10\)/)
    assert.match(style('--footer-height'), /height:var\(--footer-height\)/)
  })
})

describe('the token map motion previews', () => {
  const markup = renderToStaticMarkup(createElement(TokenMap))
  const index = TOKEN_MAP.findIndex((group) => group.title === 'Motion')
  const group = TOKEN_MAP[index]!
  const html = markup.split('<table')[index + 1]!.split('</table>')[0]!
  const rows = html.split('<tr').slice(2)
  const preview = (row: string) => row.match(/data-preview="([^"]+)" data-preview-token="([^"]+)" style="([^"]+)"/)
  const style = (token: string) => preview(rows.find((row) => row.includes(`data-tokens="${token}"`))!)![3]!

  it('ends every row with an example that runs the row’s token', () => {
    assert.match(html, /<th[^>]*>Preview<\/th><\/tr>/, 'Preview is the last header')
    assert.equal(rows.length, group.rows.length)
    rows.forEach((row, i) => {
      const token = group.rows[i]!.tokens[0]!
      const found = preview(row)
      assert.ok(found, token)
      assert.equal(found[2], token)
      assert.ok(found[3]!.includes(`var(${token})`), `${token} in ${found[3]}`)
    })
  })

  it('runs durations and eases as transitions, and scales as the hover transform', () => {
    assert.match(style('--duration-slow'), /transition:transform var\(--duration-slow\) var\(--ease-standard\)/)
    assert.match(style('--ease-out'), /transition:transform 1s var\(--ease-out\)/)
    assert.match(style('--scale-link-hover'), /--to:var\(--scale-link-hover\)/)
    assert.match(style('--scale-card-hover'), /--to:var\(--scale-card-hover\)/)
  })
})

describe('MediaWrap sizes (MEDIAWRAP)', () => {
  // A phone screenshot (1080 × 2340), a 4:3 photo and a 16:9 video, as height / width.
  const phone = 2340 / 1080
  const photo = 3 / 4
  const wide = 9 / 16

  it('tells portrait media (taller than wide) from landscape', () => {
    assert.equal(isPortrait(phone), true)
    assert.equal(isPortrait(1.25), true, 'a 4:5 photo')
    assert.equal(isPortrait(1), false, 'square')
    assert.equal(isPortrait(photo), false)
    assert.equal(isPortrait(undefined), false, 'a video before its size is known')
    assert.equal(isPortrait(Number.NaN), false)
  })

  it('shows portrait media beside text 300px wide, so a phone screenshot is readable', () => {
    assert.equal(PORTRAIT_MEDIA_WIDTH, 300)
    assert.equal(sideMediaWidth(0.42, phone), 'min(42%, 300px)')
    assert.equal(sideMediaPixels(835, 0.42, phone), 300)
    assert.equal(sideMediaPixels(500, 0.42, phone), 210, 'never more than 42% of the column')
    // A very tall capture stays at most 700px tall.
    assert.equal(sideMediaWidth(0.42, 4), 'min(42%, 175px)')
  })

  it('caps landscape media beside text at 400px tall', () => {
    assert.equal(SIDE_MEDIA_MAX_HEIGHT, 400)
    assert.equal(sideMediaWidth(0.42, photo), 'min(42%, 533px)')
    assert.equal(sideMediaWidth(300, wide), 300, 'a px width is capped too, and 300px of 16:9 is under it')
    assert.equal(sideMediaWidth(800, photo), 533)
    assert.equal(sideMediaPixels(835, 0.42, photo), 351, 'a 4:3 photo at 42% is under the cap')
  })

  it('leaves the width alone until the size is known', () => {
    assert.equal(sideMediaWidth(0.42), '42%')
    assert.equal(sideMediaWidth(0.42, Number.NaN), '42%')
    assert.equal(sideMediaPixels(835, 0.42), 351)
  })

  it('shows full-width portrait media 300px wide, and caps landscape images at 550px tall', () => {
    assert.equal(FULL_MEDIA_MAX_HEIGHT, 550)
    assert.equal(fullMediaMaxWidth(800, phone), 300)
    assert.equal(fullMediaMaxWidth(undefined, phone), 300, 'a vertical video')
    assert.equal(fullMediaMaxWidth(200, phone), 200, 'a small image keeps its own width')
    assert.equal(fullMediaMaxWidth(800, photo), 733)
    assert.equal(fullMediaMaxWidth(400, photo), 400, 'a small image keeps its own width')
    assert.equal(fullMediaMaxWidth(800, 0.25), 800, 'a wide image keeps its width')
    assert.equal(fullMediaMaxWidth(800), 800)
    assert.equal(fullMediaMaxWidth(undefined), undefined)
  })

  it('on desktop, stacks landscape media when its text fills less than half of it', () => {
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 21, mediaHeight: 400, aspect: photo }), true)
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 199, mediaHeight: 400, aspect: photo }), true)
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 200, mediaHeight: 400, aspect: photo }), false)
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 0, mediaHeight: 400 }), true, 'size not known yet: as landscape')
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 0, mediaHeight: 0 }), false)
  })

  it('on desktop, keeps portrait media beside its text, however short', () => {
    assert.equal(shouldStack({ columnWidth: 835, textHeight: 21, mediaHeight: 650, aspect: phone }), false)
    assert.equal(shouldStack({ columnWidth: 600, textHeight: 0, mediaHeight: 650, aspect: phone }), false)
  })

  it('on a phone, stacks all media, portrait and landscape, however much text it has (MEDIAWRAP)', () => {
    assert.equal(STACK_MIN_COLUMN_WIDTH, 600)
    assert.equal(shouldStack({ columnWidth: 326, textHeight: 400, mediaHeight: 297, aspect: phone }), true)
    assert.equal(shouldStack({ columnWidth: 599, textHeight: 900, mediaHeight: 297, aspect: phone }), true)
    assert.equal(shouldStack({ columnWidth: 326, textHeight: 900, mediaHeight: 103, aspect: photo }), true)
    assert.equal(shouldStack({ columnWidth: 599, textHeight: 900, mediaHeight: 103, aspect: photo }), true)
    assert.equal(shouldStack({ columnWidth: 326, textHeight: 0, mediaHeight: 0 }), true, 'size not known yet')
  })
})
