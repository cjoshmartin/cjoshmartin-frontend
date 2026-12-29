/**
 * REP-242: the design-system RichText renders every Portable Text body on the site (blog posts,
 * author bios, projects, flex pages, the home page bio and services) in place of
 * app/components/PortableTextBody, which is gone. These render sample bodies; nothing here reads
 * Sanity.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'

import { vercelStegaCombine } from '@vercel/stega'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Before RichText: sanity/env.ts (through sanity/lib/image) needs the public Sanity settings.
import './support/sanityEnv.ts'

import { CodeBlock } from '../components/design-system/content/CodeBlock.tsx'
import { MediaWrap } from '../components/design-system/content/MediaWrap.tsx'
import { RichText } from '../components/design-system/content/RichText.tsx'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

type Body = Parameters<typeof RichText>[0]['value']

let keys = 0
const key = () => `k${++keys}`
const span = (text: string, marks: string[] = []) => ({ _type: 'span' as const, _key: key(), text, marks })
function block(style: string, children: ReturnType<typeof span>[], extra: Record<string, unknown> = {}) {
  return { _type: 'block', _key: key(), style, markDefs: [], children, ...extra }
}
const image = (layout: string, ref = 'image-5893cbb9-1000x750-png', extra: Record<string, unknown> = {}) => ({
  _type: 'imageBlock',
  _key: key(),
  asset: { _ref: ref, _type: 'reference' },
  alt: 'A photo',
  layout,
  ...extra,
})
const CLIP_URL = 'https://cdn.sanity.io/files/p/d/clip.mp4'
const video = (layout: string | null, extra: Record<string, unknown> = {}) => ({
  _type: 'video',
  _key: key(),
  hasFile: true,
  status: 'ready',
  url: CLIP_URL,
  filename: 'clip.mp4',
  caption: null,
  layout,
  ...extra,
})

/** Ends a wrap: a divider doesn't wrap beside media (headings, since MEDIAWRAP's heading change, do). */
const divider = () => ({ _type: 'divider', _key: key() })

const render = (body: unknown[]) => renderToStaticMarkup(createElement(RichText, { value: body as Body }))

describe('RichText', () => {
  it('renders nothing for an empty or missing body', () => {
    assert.equal(renderToStaticMarkup(createElement(RichText, { value: null })), '')
    assert.equal(render([]), '')
  })

  it('renders paragraphs, lists and the text decorators', () => {
    const html = render([
      block('normal', [span('Plain '), span('bold', ['strong']), span(' and '), span('slanted', ['em']), span(' and '), span('x = 1', ['code'])]),
      block('normal', [span('First')], { listItem: 'bullet', level: 1 }),
      block('normal', [span('Second')], { listItem: 'bullet', level: 1 }),
      block('normal', [span('Nested')], { listItem: 'bullet', level: 2 }),
      block('normal', [span('One')], { listItem: 'number', level: 1 }),
      block('normal', [span('Sub-step')], { listItem: 'number', level: 2 }),
      block('blockquote', [span('Quoted')]),
    ])
    assert.match(html, /<p style="margin:1rem 0">Plain <strong>bold<\/strong> and <em>slanted<\/em> and <code style="[^"]+">x = 1<\/code><\/p>/)
    // Bullets and numbers, which the site's base styles take away, drawn again; a nested list gets the
    // next level's bullets or numbers and no margin.
    assert.match(
      html,
      /<ul style="margin:1rem 0;padding-left:3ch;list-style-type:disc"><li>First<\/li><li>Second<ul style="margin:0;padding-left:3ch;list-style-type:circle"><li>Nested<\/li><\/ul><\/li><\/ul>/,
    )
    assert.match(
      html,
      /<ol style="margin:1rem 0;padding-left:3ch;list-style-type:decimal"><li>One<ol style="margin:0;padding-left:3ch;list-style-type:lower-alpha"><li>Sub-step<\/li><\/ol><\/li><\/ol>/,
    )
    assert.match(html, /<blockquote>Quoted<\/blockquote>/)
  })

  it('gives headings the shared ids (the table of contents links to them) and a "#" anchor link', () => {
    const html = render([
      block('h2', [span('Getting Started!')]),
      block('h3', [span('Getting started')]),
      block('h4', [span('Wiring')]),
      block('h5', [span('Small print')]),
      block('h6', [span('Smaller print')]),
    ])
    assert.match(html, /<h2 id="getting-started" style="[^"]*scroll-margin-top:100px[^"]*"><a href="#getting-started"[^>]*><span>Getting Started!<\/span><span style="[^"]*"> #<\/span><\/a><\/h2>/)
    assert.match(html, /<h3 id="getting-started-2"[^>]*><a href="#getting-started-2"/)
    assert.match(html, /<h4 id="wiring"[^>]*><a href="#wiring"/)
    assert.match(html, /<h5 id="small-print"[^>]*><a href="#small-print"/)
    assert.match(html, /<h6 id="smaller-print"[^>]*><a href="#smaller-print"/)
  })

  it('renders an h1 block as <h1>, as the site always did, with its id and "#" anchor link', () => {
    const html = render([block('h1', [span('Big News')])])
    assert.match(html, /<h1 id="big-news" style="[^"]*scroll-margin-top:100px[^"]*"><a href="#big-news"[^>]*><span>Big News<\/span>/)
    assert.doesNotMatch(html, /<h2/)
  })

  it('gives a heading that contains a link only its id, not a second (nested) link', () => {
    const heading = block('h2', [span('See '), span('the docs', ['l1'])], { markDefs: [{ _type: 'link', _key: 'l1', href: 'https://example.com' }] })
    const html = render([heading])
    assert.match(html, /<h2 id="see-the-docs"[^>]*>See <a href="https:\/\/example.com">the docs<\/a><\/h2>/)
  })

  it('keeps link targets: new tab only when asked, internal links by type, file links to the file', () => {
    const markDefs = [
      { _type: 'link', _key: 'a', href: 'https://example.com/new', openInNewTab: true },
      { _type: 'link', _key: 'b', href: '/projects' },
      { _type: 'internalLink', _key: 'c', target: { _type: 'blogPost', slug: 'a-post' } },
      { _type: 'internalLink', _key: 'd', target: { _type: 'project', slug: 'a-project' } },
      { _type: 'internalLink', _key: 'e', target: { _type: 'flexPage', slug: 'a-page' } },
      { _type: 'internalLink', _key: 'f', target: { _type: 'homePage' } },
      { _type: 'fileLink', _key: 'g', url: 'https://cdn.sanity.io/files/p/d/resume.pdf' },
    ]
    const html = render([block('normal', ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((mark) => span(mark, [mark])), { markDefs })])
    assert.match(html, /<a href="https:\/\/example.com\/new" target="_blank" rel="noopener noreferrer">a<\/a>/)
    assert.match(html, /<a href="\/projects">b<\/a>/)
    assert.match(html, /<a href="\/blog\/a-post">c<\/a>/)
    assert.match(html, /<a href="\/projects\/a-project">d<\/a>/)
    assert.match(html, /<a href="\/flex\/a-page">e<\/a>/)
    assert.match(html, /<a href="\/">f<\/a>/)
    assert.match(html, /<a href="https:\/\/cdn.sanity.io\/files\/p\/d\/resume.pdf">g<\/a>/)
  })

  it('keeps Visual Editing markers in the text but cleans them out of attributes', () => {
    const text = vercelStegaCombine('Edit me', { origin: 'sanity.io', href: '/studio' })
    const href = vercelStegaCombine('https://example.com', { origin: 'sanity.io', href: '/studio' })
    const html = render([block('normal', [span(text, ['l'])], { markDefs: [{ _type: 'link', _key: 'l', href }] })])
    assert.ok(html.includes(`<a href="https://example.com">${text}</a>`))
  })

  it('shows inline code on the code background with its border, so it stands out from monospace text', () => {
    const html = render([block('normal', [span('Run '), span('npm test', ['code'])])])
    const style = /<code style="([^"]+)">npm test<\/code>/.exec(html)?.[1] ?? ''
    assert.match(style, /background-color:var\(--code-bg\)/)
    assert.match(style, /border:1px solid var\(--code-border\)/)
    assert.match(style, /color:var\(--code-fg\)/)
    assert.match(style, /padding:0\.1em 0\.35em/)
  })

  it('renders code with CodeBlock, highlighted for its language in the phosphor theme', () => {
    const html = render([{ _type: 'code', _key: key(), language: 'javascript', code: 'const zip = new JSZip();\n' }])
    assert.match(html, /<pre style="[^"]*background-color:var\(--code-bg\)/)
    assert.match(html, /<code class="language-javascript"/)
    assert.match(html, /<span class="token token" style="color:var\(--code-keyword\)">const<\/span>/)
  })

  it('renders a full-width image with MediaWrap at its own aspect ratio, never cropped, at most its 800px rendition wide and 550px tall', () => {
    const html = render([image('fullwidth')])
    // 1000 × 750 at 800px wide would be 600px tall: 733px wide makes it 550px.
    assert.match(html, /<div style="display:flex;flex-direction:column;gap:24px;--code-white-space:pre"><figure style="margin:0 auto;width:100%;max-width:733px[^"]*">/, 'MediaWrap, full width')
    assert.match(html, /aspect-ratio:1 \/ 0.75/)
    assert.match(html, /<img [^>]*object-fit:cover/, 'a photo, like the left and right images')
    assert.doesNotMatch(html, /<figcaption/, 'no caption set, none shown')
    assert.doesNotMatch(html, /<canvas/)
    assert.ok(html.includes(encodeURIComponent('https://cdn.sanity.io/images/abc123/production/5893cbb9-1000x750.png?')))
  })

  it('wraps the paragraphs after a left or right image around it with MediaWrap, links and all', () => {
    const paragraph = block('normal', [span('Read '), span('the guide', ['l'])], { markDefs: [{ _type: 'link', _key: 'l', href: 'https://example.com/guide', openInNewTab: true }] })
    const left = render([image('left'), paragraph, block('normal', [span('More text.')]), divider()])
    // 42% of the column, but no wider than 533px, which makes a 4:3 image 400px tall.
    assert.match(left, /<div style="display:flow-root"><div style="float:left;width:min\(42%, 533px\)[^"]*">/)
    assert.match(left, /<p style="margin:0 0 1rem">Read <a href="https:\/\/example.com\/guide" target="_blank" rel="noopener noreferrer">the guide<\/a><\/p><p style="margin:0 0 1rem">More text.<\/p><\/div>/)
    assert.match(left, /<\/div><\/div><hr /, 'the divider comes after the wrap')
    assert.match(left, /aspect-ratio:1 \/ 0.75/)

    const right = render([image('right'), paragraph])
    assert.match(right, /<div style="display:flow-root"><div style="float:right;width:min\(42%, 533px\)/)
  })

  it('wraps code blocks beside a left or right image like paragraphs, their long lines wrapped, at least 30 characters wide (MEDIAWRAP)', () => {
    const code = (text: string) => ({ _type: 'code', _key: key(), language: 'text', code: text })
    const html = render([
      video('right'),
      block('normal', [span('Link in with:')]),
      code('pokemon://pokemon/1\n'),
      block('normal', [span('Then set:')]),
      code('{\n\t"expo": {}\n}'),
      block('normal', [span('Then publish.')]),
      divider(),
    ])
    // The paragraphs and both code blocks, one line or three, are all inside the wrap; the heading comes after it.
    assert.match(
      html,
      /<div style="display:flow-root"><div style="float:right[^"]*">[\s\S]*<\/div><p style="margin:0 0 1rem">Link in with:<\/p><div [^>]*><pre [^>]*>[\s\S]*pokemon:\/\/pokemon\/1[\s\S]*<\/pre><\/div><p style="margin:0 0 1rem">Then set:<\/p><div [^>]*><pre [^>]*>[\s\S]*expo[\s\S]*<\/pre><\/div><p style="margin:0 0 1rem">Then publish.<\/p><\/div><\/div><hr /,
    )
    // At least as wide as its longest line (a tab counts as 4), up to 30 characters, so it moves below the media when even that doesn't fit.
    const minWidth = (chars: number) => `<div style="display:flow-root;margin:-0.5em 0 calc(1rem - 0.5em);font-family:var(--font-mono);font-size:var(--text-14);min-width:min(100%, calc(${chars}ch + 5.5em))"><pre `
    assert.ok(html.includes(minWidth(19)), 'pokemon://pokemon/1 is 19 characters')
    assert.ok(html.includes(minWidth(14)), 'a tab and "expo": {} is 14 characters')

    // Beside the media, long lines wrap (indented past the line number) instead of scrolling;
    // outside a wrap they still scroll. Full-width media turns wrapping back off (MediaWrap test below).
    assert.match(html, /<code class="language-text" style="white-space:var\(--code-white-space, pre-wrap\);[^"]*overflow-wrap:anywhere"><span style="display:block;padding-left:3.25em;text-indent:-3.25em">/)
    assert.doesNotMatch(render([code('pokemon://pokemon/1')]), /pre-wrap/)
    // A line longer than 30 characters wraps, so the block only needs room for 30 beside the media.
    assert.ok(render([video('left'), code('eas build --platform=ios --profile=production --non-interactive')]).includes(minWidth(30)))

    // Code right after the media is wrapped too.
    assert.match(render([image('left'), code('a\nb')]), /<div style="display:flow-root"><div style="float:left[^"]*">[\s\S]*<\/div><div [^>]*><pre /)
  })

  it('wraps bullet and numbered lists beside a left or right image like paragraphs, and the text after them too (MEDIAWRAP)', () => {
    const html = render([
      image('right'),
      block('normal', [span('Download the app:')]),
      block('normal', [span('Android link')], { listItem: 'bullet', level: 1 }),
      block('normal', [span('IOS link')], { listItem: 'bullet', level: 1 }),
      block('normal', [span('TestFlight')], { listItem: 'bullet', level: 2 }),
      block('normal', [span('We can see the device.')]),
      divider(),
    ])
    // The list and the paragraph after it are inside the wrap; the heading comes after it. The list
    // has 1rem below it, like a paragraph beside media, and a nested list none. Beside a right image
    // its bullets hang left, away from the image, so it needs no layout box of its own.
    assert.match(
      html,
      /<div style="display:flow-root"><div style="float:right[^"]*">[\s\S]*<\/div><p style="margin:0 0 1rem">Download the app:<\/p><ul style="margin:0 0 1rem;padding-left:3ch;list-style-type:disc"><li>Android link<\/li><li>IOS link<ul style="margin:0;padding-left:3ch;list-style-type:circle"><li>TestFlight<\/li><\/ul><\/li><\/ul><p style="margin:0 0 1rem">We can see the device.<\/p><\/div><\/div><hr /,
    )

    // A numbered list right after a left image is wrapped too, in its own layout box (flow-root), so
    // its numbers sit beside the image, not over it.
    assert.match(
      render([image('left'), block('normal', [span('One')], { listItem: 'number', level: 1 }), block('normal', [span('Two')], { listItem: 'number', level: 1 })]),
      /<div style="display:flow-root"><div style="float:left[^"]*">[\s\S]*<\/div><ol style="margin:0 0 1rem;padding-left:3ch;list-style-type:decimal;display:flow-root"><li>One<\/li><li>Two<\/li><\/ol><\/div>/,
    )
  })

  it('wraps a link list beside a left or right image like a paragraph, in its own box, and the text after it too', () => {
    const links = (label?: string) => ({
      _type: 'linkList',
      _key: key(),
      ...(label ? { label } : {}),
      links: [{ _type: 'linkListItem', _key: key(), title: 'Expo universal links', url: 'https://docs.expo.dev/linking/ios-universal-links/' }],
    })
    for (const align of ['left', 'right']) {
      const html = render([
        image(align),
        block('normal', [span('After following the guide:')]),
        links('Docs'),
        block('normal', [span('It opens the app.')]),
        divider(),
      ])
      // The link list and the paragraph after it are inside the wrap; the heading comes after it.
      // The list is in its own layout box (flow-root), so its dashed rule and hover background sit
      // beside the image, not under it, with 1rem above and below as outside a wrap.
      assert.match(
        html,
        new RegExp(
          `<div style="display:flow-root"><div style="float:${align}[^"]*">[\\s\\S]*</div><p style="margin:0 0 1rem">After following the guide:</p>` +
            `<div style="display:flow-root;margin:-1rem 0 0"><div style="margin:1rem 0;border-left:1px dashed var\\(--gray-3\\)">[\\s\\S]*Docs[\\s\\S]*Expo universal links[\\s\\S]*</ul></div></div>` +
            `<p style="margin:0 0 1rem">It opens the app.</p></div></div><hr `,
        ),
        `layout ${align}`,
      )
    }

    // A link list right after the image is wrapped too.
    assert.match(render([image('right'), links()]), /<div style="display:flow-root"><div style="float:right[^"]*">[\s\S]*<\/div><div style="display:flow-root;margin:-1rem 0 0"><div style="margin:1rem 0;border-left/)
    // Outside a wrap it renders as before, with no box of its own.
    assert.match(render([links()]), /^<div><div style="margin:1rem 0;border-left/)
  })

  it('wraps headings beside a left or right image like paragraphs, with their ids and anchors, and no space above', () => {
    const html = render([image('left'), block('h3', [span('Guest List')]), block('normal', [span('To save space.')]), block('h2', [span('Result')]), divider()])
    // The section's heading starts level with the top of the image (none above, 1rem below, like a
    // paragraph beside media); a later heading keeps 1rem above from the text before it.
    assert.match(
      html,
      /<div style="display:flow-root"><div style="float:left[^"]*">[\s\S]*<\/div><h3 id="guest-list" style="margin:0 0 1rem;scroll-margin-top:[^"]*"><a href="#guest-list"[\s\S]*?<\/h3><p style="margin:0 0 1rem">To save space.<\/p><h2 id="result" style="margin:0 0 1rem;[\s\S]*?<\/h2><\/div><\/div><hr /,
    )
    // Outside a wrap a heading keeps 1rem above and below.
    assert.match(render([block('h2', [span('Result')])]), /<h2 id="result" style="margin:1rem 0;/)
  })

  it('keeps a left or right image with nothing to wrap after it on its side, alone (MEDIAWRAP)', () => {
    for (const next of [[image('right')], [divider()], []]) {
      const html = render([image('left'), ...next])
      assert.match(html, /<div><div style="margin-top:1rem"><div style="display:flow-root"><div style="float:left;width:min\(42%, 533px\)[^"]*"><figure[^>]*>[\s\S]*?<\/figure><\/div><\/div><\/div>/)
    }
  })

  it('shows a phone screenshot 300px wide, beside text or full width, so its text stays readable (MEDIAWRAP)', () => {
    const phone = 'image-5893cbb9-1080x2340-png'
    const beside = render([image('left', phone), block('normal', [span('Before making a connection:')])])
    assert.match(beside, /<div style="display:flow-root"><div style="float:left;width:min\(42%, 300px\)/)
    const full = render([image('fullwidth', phone)])
    assert.match(full, /<figure style="margin:0 auto;width:100%;max-width:300px/)
  })

  it('shows the caption set in Sanity under an image, full width or beside text', () => {
    const full = render([image('fullwidth', undefined, { caption: 'The old app' })])
    assert.match(full, /<img [^>]*\/><figcaption[^>]*>The old app<\/figcaption><\/figure>/)
    const left = render([image('left', undefined, { caption: 'Beside' }), block('normal', [span('Text.')])])
    assert.match(left, /float:left[^>]*><figure[^>]*><img [^>]*\/><figcaption[^>]*>Beside<\/figcaption>/)
  })

  it('plays a converted video full width with MediaWrap: whole (letterboxed, not cropped), with controls and its caption', () => {
    for (const layout of ['fullwidth', null]) {
      const html = render([video(layout, { caption: 'A recording' })])
      assert.match(html, /<figure style="margin:0 auto;width:100%[^"]*"><video src="https:\/\/cdn.sanity.io\/files\/p\/d\/clip.mp4" autoPlay="" loop="" muted="" playsInline="" controls="" preload="metadata" style="[^"]*max-height:550px;object-fit:contain[^"]*"><\/video><figcaption[^>]*>A recording<\/figcaption>/, `layout ${layout}`)
      assert.doesNotMatch(html, /flow-root/)
    }
  })

  it('wraps the paragraphs after a left or right video around it, the whole frame at its own aspect ratio', () => {
    const left = render([video('left'), block('normal', [span('First.')]), block('normal', [span('Second.')]), divider()])
    assert.match(left, /<div style="display:flow-root"><div style="float:left;width:42%[^"]*"><figure[^>]*><video src="https:\/\/cdn.sanity.io\/files\/p\/d\/clip.mp4"[^>]*controls=""[^>]*style="[^"]*height:auto;max-height:none[^"]*"><\/video><\/figure><\/div><p style="margin:0 0 1rem">First.<\/p><p style="margin:0 0 1rem">Second.<\/p><\/div>/)
    assert.match(left, /<\/div><\/div><hr /, 'the divider comes after the wrap')
    assert.match(render([video('right'), block('normal', [span('Text.')])]), /<div style="display:flow-root"><div style="float:right;width:42%/)
    // A heading next: it wraps too.
    assert.match(render([video('right'), block('h2', [span('Next')])]), /<div style="display:flow-root"><div style="float:right;width:42%[^"]*">[\s\S]*<\/div><h2 id="next" style="margin:0 0 1rem;/)
    // Two in a row: each on its side, the first alone and the second wrapping what follows.
    const pair = render([video('left'), video('right'), block('normal', [span('Settings.')])])
    assert.match(pair, /<div style="display:flow-root"><div style="float:left;width:42%[^"]*"><figure[^>]*><video [^>]*><\/video><\/figure><\/div><\/div><\/div><div style="margin-top:1rem"><div style="display:flow-root"><div style="float:right;width:42%[^"]*">[\s\S]*<\/div><p style="margin:0 0 1rem">Settings.<\/p>/)
  })

  it('renders nothing for a video that is not converted yet', () => {
    const warn = console.warn
    console.warn = () => {}
    try {
      assert.equal(render([{ _type: 'video', _key: key(), hasFile: true, status: 'processing', url: null, filename: 'clip.mov' }]), '<div></div>')
      // A left one too: the paragraphs after it render as usual, with no empty wrap.
      assert.equal(render([video('left', { status: 'processing', url: null }), block('normal', [span('Text.')])]), '<div><p style="margin:1rem 0">Text.</p></div>')
    } finally {
      console.warn = warn
    }
  })

  it('embeds YouTube with YouTubeEmbed (full screen allowed) and STL models with ModelViewer', () => {
    const html = render([
      { _type: 'youtube', _key: key(), url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      { _type: 'stlModel', _key: key(), fileUrl: 'https://cdn.sanity.io/files/p/d/key.stl', fileName: 'key.stl', scale: 30 },
    ])
    assert.match(html, /<iframe src="https:\/\/www.youtube(-nocookie)?.com\/embed\/dQw4w9WgXcQ[^"]*" style="[^"]*aspect-ratio:16 \/ 9[^"]*"[^>]*allowFullScreen=""[^>]*title="YouTube video player">/)
    assert.ok(html.includes('(drag the model or the bar to turn it)'), 'the model viewer')
    assert.doesNotMatch(html, /STL|three-fiber/i, 'not the old viewer')
  })

  it('renders a divider', () => {
    assert.match(render([{ _type: 'divider', _key: key() }]), /<hr style="border:0;border-top:1px solid var\(--border\)"\/>/)
  })
})

describe('CodeBlock', () => {
  it('highlights each language a Sanity code block can store', () => {
    const yaml = renderToStaticMarkup(createElement(CodeBlock, { language: 'yaml', code: 'name: deploy # the workflow' }))
    assert.match(yaml, /<span class="token token" style="color:var\(--code-comment\);font-style:italic"># the workflow<\/span>/)
    const bash = renderToStaticMarkup(createElement(CodeBlock, { language: 'bash', code: 'echo "hi"' }))
    assert.match(bash, /<span class="token token" style="color:var\(--code-string\)">&quot;hi&quot;<\/span>/)
  })

  it('numbers the lines', () => {
    const html = renderToStaticMarkup(createElement(CodeBlock, { language: 'cpp', code: 'int a;\nint b;' }))
    assert.match(html, /style="[^"]*color:var\(--code-line-number\);font-style:normal">1<\/span>/)
    assert.match(html, /style="[^"]*color:var\(--code-line-number\);font-style:normal">2<\/span>/)
  })

  it('shows code with no language as plain text', () => {
    const html = renderToStaticMarkup(createElement(CodeBlock, { code: 'const a = "x" // c' }))
    assert.ok(html.includes('<span>const a = &quot;x&quot; // c</span>'))
    assert.doesNotMatch(html, /class="token/)
  })
})

describe('MediaWrap with rich content', () => {
  it('lets code below full-width media scroll again, as code does outside a wrap (MEDIAWRAP)', () => {
    // On a phone the media stacks (shouldStack) and lays out as align "full".
    const html = renderToStaticMarkup(createElement(MediaWrap, { align: 'full', src: '/photo.png' }, createElement(CodeBlock, { code: 'a long line', wrapLongLines: true })))
    assert.match(html, /<div style="display:flex;flex-direction:column;gap:24px;--code-white-space:pre">/)
    assert.match(html, /white-space:var\(--code-white-space, pre-wrap\)/)
  })

  it('adds no text box under full-width media when the rich content is empty (left or right media alone, on a phone)', () => {
    const alone = renderToStaticMarkup(createElement(MediaWrap, { align: 'full', src: '/photo.png' }, []))
    assert.match(alone, /<\/figure><\/div>$/, 'nothing after the media, so no gap below it')
    const withText = renderToStaticMarkup(createElement(MediaWrap, { align: 'full', src: '/photo.png' }, createElement('p', null, 'Text')))
    assert.match(withText, /<\/figure><div><p>Text<\/p><\/div><\/div>$/)
  })

  it('floats the media beside the children and shows an image whole at mediaAspect', () => {
    const html = renderToStaticMarkup(
      createElement(MediaWrap, { align: 'right', src: '/photo.png', mediaAspect: 0.5 }, createElement('p', null, 'Beside it.')),
    )
    assert.match(html, /<div style="display:flow-root"><div style="float:right;width:min\(42%, 800px\);margin:0 0 8px 24px"><figure/)
    assert.match(html, /aspect-ratio:1 \/ 0.5/)
    assert.match(html, /<p>Beside it\.<\/p><\/div>$/)
  })
})

describe('the replaced rich-text components', () => {
  const removed = [
    'app/components/PortableTextBody',
    'app/components/STLFileArea.tsx',
    'app/components/STLFileAreaLazy.tsx',
    'app/components/STLErrorBoundary.tsx',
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
        for (const path of ['PortableTextBody', 'CodeArea', 'STLFileArea', 'STLErrorBoundary']) {
          assert.ok(!spec!.includes(path), `${relative(ROOT, file)} imports ${spec}`)
        }
      }
    }
  })

  it('every page that renders a Portable Text body uses RichText', () => {
    for (const [file, count] of [
      ['app/blog/[slug]/page.tsx', 2],
      ['app/projects/[slug]/page.tsx', 1],
      ['app/flex/[slug]/page.tsx', 1],
      ['app/page.tsx', 1],
      ['app/components/Services/Services.tsx', 1],
    ] as const) {
      assert.equal(read(file).match(/<RichText value=/g)?.length ?? 0, count, file)
    }
  })

  it('left app/globals.css no rich-text rules (RichText styles itself)', () => {
    assert.doesNotMatch(read('app/globals.css'), /richtext-image|responsive-object|rich-text-heading|anchor-pound|anchor-link/)
  })
})
