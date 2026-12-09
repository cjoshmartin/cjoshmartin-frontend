/**
 * The testimonial card the site and the Studio share (app/components/Testimonial/TestimonialCard.tsx),
 * rendered to static markup at its props. CSS module class names render as themselves
 * (test/support/hooks.mjs).
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { parseAsciiArt, type AsciiArt } from '../app/components/Testimonial/asciiArt.ts'
import TestimonialCard, { type TestimonialCardData, type TestimonialCardProps } from '../app/components/Testimonial/TestimonialCard.tsx'

// The generator's markup (studio/functions/testimonial-ascii-art/generate.ts renderAsciiArtHtml).
const GENERATED =
  '<span>\n' +
  '  <span style="color: #373737">:</span>\n' +
  '  <span style="color: #3c3c3e">&gt;</span>\n' +
  '  <br/>\n' +
  '  <span style="color: #dad3dc">&amp;</span>\n' +
  '</span>\n'

function art(markup: string): AsciiArt | null {
  const parsed = parseAsciiArt(markup)
  return parsed.ok ? parsed.art : null
}

const TESTIMONIAL: TestimonialCardData = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'Analyst',
  relationship: 'worked together on the engine',
  link: 'https://example.com/ada',
  body: 'Josh made the numbers sing.',
  asciiArt: art(GENERATED),
  imageAlt: 'Ada at her desk',
}

function render(
  props: Omit<Partial<TestimonialCardProps>, 'testimonial'> & { testimonial?: Partial<TestimonialCardData> } = {},
): string {
  return renderToStaticMarkup(
    createElement(TestimonialCard, { ...props, testimonial: { ...TESTIMONIAL, ...props.testimonial } }),
  )
}

/** The inside of the portrait (the art's box), from the first tag after `class="image"` to its close. */
function portrait(markup: string): string {
  const match = /<div class="image"[^>]*>([\s\S]*?)<\/div>/.exec(markup)
  assert.ok(match, `no portrait in ${markup}`)
  return match[1]!
}

describe('TestimonialCard', () => {
  it('keeps the art out of the page text (screen readers, text extractors, snippets), but not the photo', () => {
    const markup = render({
      renderRevealedImage: ({ className, alt }) => createElement('img', { className, alt, src: 'https://cdn.example.com/ada.jpg' }),
    })
    // The art box is hidden; the photo and its alt text come after it, outside it.
    assert.ok(
      /<div class="image" style="opacity:1" aria-hidden="true" data-nosnippet="">[\s\S]*?<\/div><img class="revealedImage" alt="Ada at her desk"/.test(markup),
      markup,
    )
  })

  it('renders the art in the portrait as colored spans and line breaks', () => {
    assert.equal(
      portrait(render()),
      '<span>\n' +
        '  <span style="color:#373737">:</span>\n' +
        '  <span style="color:#3c3c3e">&gt;</span>\n' +
        '  <br/>\n' +
        '  <span style="color:#dad3dc">&amp;</span>\n' +
        '</span>\n',
    )
  })

  it('renders the quote, then name // job title // relationship', () => {
    const markup = render()
    assert.ok(markup.includes('<div class="contentContainer">Josh made the numbers sing.<div class="infoContainer"'))
    assert.ok(
      markup.includes(
        '<h3><a href="https://example.com/ada" target="blank">Ada Lovelace</a></h3>' +
          '<h3>//</h3><h3>Analyst</h3><h3>//</h3>' +
          '<h3 style="max-width:15rem;text-transform:capitalize">worked together on the engine</h3>',
      ),
      markup,
    )
  })

  it('renders no art when the stored art is not the generator markup, and injects nothing', () => {
    const injected = '<img src="x" onerror="alert(1)"><span style="color: #ffffff">a</span>'
    assert.equal(parseAsciiArt(injected).ok, false)
    const markup = render({ testimonial: { asciiArt: art(injected) } })
    assert.equal(portrait(markup), '')
    assert.ok(!markup.includes('<img'), markup)
    assert.ok(!markup.includes('onerror'), markup)
  })

  it('renders an empty portrait when there is no art', () => {
    assert.equal(portrait(render({ testimonial: { asciiArt: null } })), '')
  })

  it('stacks on narrow screens in the responsive layout and keeps the row in the desktop layout', () => {
    assert.ok(render().startsWith('<div class="container responsive">'))
    assert.ok(render({ layout: 'responsive' }).startsWith('<div class="container responsive">'))
    assert.ok(render({ layout: 'desktop' }).startsWith('<div class="container">'))
  })

  it('hands the image slot the photo class and alt text, with the photo hidden until hover', () => {
    const markup = render({
      renderRevealedImage: ({ className, alt, isRevealed }) =>
        createElement('img', { className, alt, src: 'https://cdn.example.com/ada.jpg', 'data-revealed': String(isRevealed) }),
    })
    assert.ok(
      markup.includes('<img class="revealedImage" alt="Ada at her desk" src="https://cdn.example.com/ada.jpg" data-revealed="false"/>'),
      markup,
    )
    assert.ok(!render().includes('revealedImage'))
  })

  it('hides the portrait and the job title on /screen', () => {
    const markup = render({ hideImage: true })
    assert.ok(markup.includes('<div class="imageWrapper" style="display:none">'), markup)
    assert.ok(!markup.includes('Analyst'), markup)
    assert.ok(markup.includes('<div class="infoContainer" style="max-width:initial">'), markup)
    assert.ok(markup.includes('Ada Lovelace</a></h3><h3>//</h3><h3 style="max-width:15rem'), markup)
  })
})
