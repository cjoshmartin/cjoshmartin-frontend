/**
 * Fixes from the REP-242 review in the design-system components the site now uses: the progress
 * bar's timer (testimonial rotation with reduced motion), the Typewriter's text for screen readers
 * and crawlers, decorative DitheredImages, and no broken Visual Editing (stega) data in the
 * testimonial's alt text or a "read next" intro. Nothing here reads Sanity.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { vercelStegaCombine } from '@vercel/stega'
import { stegaClean } from '@sanity/client/stega'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { RecommendedPostCard } from '../components/design-system/cards/RecommendedPostCard.tsx'
import { Typewriter } from '../components/design-system/content/Typewriter.tsx'
import { ProgressBar } from '../components/design-system/feedback/ProgressBar.tsx'
import { startProgressTimer, type TimerApi } from '../components/design-system/feedback/progressTimer.ts'
import { BAR_WRAP_KEYFRAMES, barWrapAnimation } from '../components/design-system/feedback/segmentedBar.ts'
import { DitheredImage } from '../components/design-system/media/DitheredImage.tsx'
import { Testimonial } from '../components/design-system/testimonial/Testimonial.tsx'

/** Text with a Visual Editing marker on the end, as sanityFetch returns it in Draft Mode. */
const withStega = (text: string, path: string) => vercelStegaCombine(text, { origin: 'sanity.io', href: `/studio/intent/edit/id=abc;path=${path}` })

describe('ProgressBar timer (progressTimer.ts)', () => {
  /** Timers that record what was scheduled and cancelled, and run nothing by themselves. */
  function fakeTimers() {
    const scheduled: { callback: () => void; ms: number; handle: number }[] = []
    const cleared: unknown[] = []
    const timers: TimerApi = {
      set: (callback, ms) => {
        const handle = scheduled.length + 1
        scheduled.push({ callback, ms, handle })
        return handle
      },
      clear: (handle) => cleared.push(handle),
    }
    return { timers, scheduled, cleared }
  }

  it('finishes the 30-second testimonial bar after 30 000 ms, whatever the motion setting', () => {
    const { timers, scheduled } = fakeTimers()
    let done = 0
    startProgressTimer(30, () => done++, timers)
    assert.deepEqual(scheduled.map((s) => s.ms), [30_000])
    assert.equal(done, 0, 'nothing fires before the timer does')
    scheduled[0]!.callback()
    assert.equal(done, 1)
  })

  it('uses the bar’s own duration (the kiosk’s 15 s)', () => {
    const { timers, scheduled } = fakeTimers()
    startProgressTimer(15, () => {}, timers)
    assert.deepEqual(scheduled.map((s) => s.ms), [15_000])
  })

  it('cancels the timer when the bar restarts or unmounts', () => {
    const { timers, scheduled, cleared } = fakeTimers()
    const stop = startProgressTimer(30, () => {}, timers)
    stop()
    assert.deepEqual(cleared, [scheduled[0]!.handle])
  })

  it('is what finishes ProgressBar: the bar no longer waits for its fill animation to end', () => {
    const source = readFileSync(join(import.meta.dirname, '../components/design-system/feedback/ProgressBar.tsx'), 'utf8')
    assert.match(source, /return startProgressTimer\(duration, /)
    assert.doesNotMatch(source, /onAnimationEnd/)
  })

  it('runs on the real setTimeout by default', async () => {
    let done = false
    await new Promise<void>((resolve) => startProgressTimer(0.01, () => { done = true; resolve() }))
    assert.ok(done)
  })
})

describe('ProgressBar looks like the STL viewer bar (segmentedBar.ts)', () => {
  const SEGMENTS = (ink: string) => `background:repeating-linear-gradient(90deg, ${ink} 0 7px, transparent 7px 9px)`

  it('draws glowing mint blocks in a 1px frame, height included', () => {
    const markup = renderToStaticMarkup(createElement(ProgressBar, { value: 0.5 }))
    assert.match(markup, /^<div style="width:100%;position:relative;box-sizing:border-box;height:16px;padding:2px;border:1px solid var\(--mint\);box-shadow:0 0 6px var\(--mint\)">/)
    assert.ok(markup.includes(`width:50%;${SEGMENTS('var(--mint)')};box-shadow:0 0 6px var(--mint)`))
  })

  it('draws in black on light surfaces, and without the frame when asked', () => {
    assert.ok(renderToStaticMarkup(createElement(ProgressBar, { value: 1, tone: 'black' })).includes(SEGMENTS('var(--black)')))
    const bare = renderToStaticMarkup(createElement(ProgressBar, { value: 1, track: false, height: 20 }))
    assert.match(bare, /^<div style="position:relative;width:100%;height:20px">/)
    assert.doesNotMatch(bare, /border:/)
  })

  it('drops the glow (frame, blocks and the wrap flare) with glow={false}', () => {
    const flat = renderToStaticMarkup(createElement(ProgressBar, { value: 0.5, tone: 'black', glow: false }))
    assert.match(flat, /^<div style="width:100%;position:relative;box-sizing:border-box;height:16px;padding:2px;border:1px solid var\(--black\)">/)
    assert.ok(flat.includes(`width:50%;${SEGMENTS('var(--black)')}"`))
    assert.doesNotMatch(flat, /style="[^"]*box-shadow/)
    const source = readFileSync(join(import.meta.dirname, '../components/design-system/feedback/ProgressBar.tsx'), 'utf8')
    assert.match(source, /wrapped && track && glow/)
  })

  it('grows the blocks over the timer', () => {
    const markup = renderToStaticMarkup(createElement(ProgressBar, { duration: 15 }))
    assert.ok(markup.includes(`width:0;${SEGMENTS('var(--mint)')};box-shadow:0 0 6px var(--mint);animation:ds-progress-15 15s linear forwards`))
  })

  it('plays the viewer\u2019s wrap when it starts over: the same 7 steps of 60ms', () => {
    // ModelViewer, per 60ms step of its 420ms wrap: fill opacity step % 2 ? 0.1 : 1; old fill
    // step % 2 ? 0.15 : 1 - step / 7; frame glow 14 - step * 1.5 px with an 8px inner glow.
    assert.ok(BAR_WRAP_KEYFRAMES.includes('@keyframes ds-bar-blink{0%{opacity:1}14.29%{opacity:0.1}28.57%{opacity:1}42.86%{opacity:0.1}57.14%{opacity:1}71.43%{opacity:0.1}85.71%{opacity:1}100%{opacity:1}}'))
    assert.ok(BAR_WRAP_KEYFRAMES.includes('@keyframes ds-bar-ghost{0%{opacity:1}14.29%{opacity:0.15}28.57%{opacity:0.714}42.86%{opacity:0.15}57.14%{opacity:0.429}71.43%{opacity:0.15}85.71%{opacity:0.143}100%{opacity:0}}'))
    assert.match(BAR_WRAP_KEYFRAMES, /@keyframes ds-bar-flare\{0%\{box-shadow:0 0 14px var\(--bar-ink\),inset 0 0 8px [^}]*\}14\.29%\{box-shadow:0 0 12\.5px[^}]*\}[^@]*85\.71%\{box-shadow:0 0 5px[^}]*\}100%\{box-shadow:none\}\}/)
    assert.deepEqual(barWrapAnimation, { blink: 'ds-bar-blink 420ms step-end', ghost: 'ds-bar-ghost 420ms step-end forwards', flare: 'ds-bar-flare 420ms step-end forwards' })
  })

  it('does not play the wrap on its first fill, only when it starts over', () => {
    const markup = renderToStaticMarkup(createElement(ProgressBar, { duration: 30, loop: true }))
    assert.ok(markup.includes('@keyframes ds-bar-blink{'), 'the keyframes are there for later laps')
    assert.doesNotMatch(markup, /animation:ds-bar-(ghost|flare)|ds-bar-blink 420ms/)
    const source = readFileSync(join(import.meta.dirname, '../components/design-system/feedback/ProgressBar.tsx'), 'utf8')
    assert.match(source, /const wrapped = value == null && start !== firstStart/)
    assert.match(source, /\(wrapped \? ', ' \+ barWrapAnimation\.blink : ''\)/)
  })

  it('is the same bar ModelViewer draws', () => {
    const source = readFileSync(join(import.meta.dirname, '../components/design-system/media/ModelViewer.tsx'), 'utf8')
    assert.match(source, /\.\.\.barFrameStyle\(ink, 16\)/)
    assert.match(source, /style=\{barFillStyle\(ink, "0"\)\}/)
  })
})

describe('Typewriter', () => {
  const TEXT = 'Lets gather a little info about your project so we can better help you and get this process started!'
  const markup = renderToStaticMarkup(createElement(Typewriter, { text: TEXT }))

  it('puts the whole text in the server HTML, visually hidden but not hidden from screen readers', () => {
    const hidden = markup.match(/<span style="([^"]*)">([^<]*)<\/span>/)
    assert.ok(hidden, markup)
    assert.equal(hidden[2], TEXT)
    assert.match(hidden[1]!, /position:absolute;width:1px;height:1px/)
    assert.match(hidden[1]!, /clip-path:inset\(50%\)/)
  })

  it('hides the typed copy and the cursor from screen readers, and has no aria-label on a plain span', () => {
    assert.doesNotMatch(markup, /aria-label/)
    const ariaHidden = Array.from(markup.matchAll(/<span aria-hidden="true"[^>]*>([^<]*)<\/span>/g), (m) => m[1])
    assert.deepEqual(ariaHidden, ['', '|'])
  })
})

describe('DitheredImage', () => {
  const render = (alt?: string) => renderToStaticMarkup(createElement(DitheredImage, { src: 'https://example.com/a.jpg', alt }))
  // (React puts a <link rel="preload"> for the photo first.)
  const frame = (markup: string) => markup.match(/<div ([^>]*)>/)?.[1] ?? ''

  it('is an image named by its alt text', () => {
    assert.match(frame(render('Ada at her desk')), /^role="img" aria-label="Ada at her desk"/)
  })

  it('is decorative with an empty or missing alt: hidden from screen readers, no role or label', () => {
    for (const alt of ['', undefined]) {
      const attrs = frame(render(alt))
      assert.match(attrs, /^aria-hidden="true"/, String(alt))
      assert.doesNotMatch(attrs, /role=|aria-label/, String(alt))
    }
  })
})

describe('DitheredImage with reduced motion', () => {
  it('renders the same fade in the browser as on the server, so hydration matches (tokens.css zeroes it)', () => {
    const g = globalThis as { window?: unknown }
    g.window = { matchMedia: () => ({ matches: true }) }
    try {
      const markup = renderToStaticMarkup(createElement(DitheredImage, { src: 'https://example.com/a.jpg', alt: 'A' }))
      assert.match(markup, /<canvas aria-hidden="true" style="[^"]*transition:opacity 600ms steps\(6\)/)
    } finally {
      delete g.window
    }
  })
})

describe('the design-system Testimonial', () => {
  it('builds the default alt text from the names without their Visual Editing markers', () => {
    const firstName = withStega('Ada', 'firstName')
    const lastName = withStega('Lovelace', 'lastName')
    assert.notEqual(firstName, 'Ada', 'the sample carries stega')
    const markup = renderToStaticMarkup(
      createElement(Testimonial, { firstName, lastName, jobTitle: 'Analyst', relationship: 'client', body: 'Hi', photo: 'https://example.com/ada.jpg' }),
    )
    assert.match(markup, /role="img" aria-label="Ada Lovelace"/)
    // The names themselves, in the text, keep their markers for Visual Editing.
    assert.ok(markup.includes(`>${firstName} ${lastName}</a>`), markup)
  })

  it('uses photoAlt when there is one', () => {
    const markup = renderToStaticMarkup(
      createElement(Testimonial, { firstName: 'Ada', lastName: 'Lovelace', jobTitle: '', relationship: '', body: '', photo: 'https://example.com/ada.jpg', photoAlt: 'Ada at her desk' }),
    )
    assert.match(markup, /role="img" aria-label="Ada at her desk"/)
  })

  it('pads the white block and keeps the portrait and quote together, centered, at most 44rem wide', () => {
    const markup = renderToStaticMarkup(
      createElement(Testimonial, { firstName: 'Ada', lastName: 'Lovelace', jobTitle: 'Analyst', relationship: 'client', body: 'Hi', photo: 'https://example.com/ada.jpg' }),
    )
    // The white block: padded on every side, so the portrait never touches its edge on the black page.
    assert.match(markup, /<div data-surface="paper" style="display:flex;align-items:center;justify-content:center;min-height:250px;padding:var\(--space-4\);box-sizing:border-box;[^"]*">/)
    // The portrait and the text in one centered group, capped at its tablet width.
    assert.match(markup, /<div data-testimonial-row="" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:var\(--space-8\);width:100%;box-sizing:border-box;max-width:44rem"><div style="position:relative;min-width:208px/)
    assert.doesNotMatch(markup, /data-portrait-center/, 'centered unless told where the portrait goes')
  })

  it('puts the portrait\u2019s center at portraitCenter from 1024px up (under the home page heading)', () => {
    const props = { firstName: 'Ada', lastName: 'Lovelace', jobTitle: 'Analyst', relationship: 'client', body: 'Hi', photo: 'https://example.com/ada.jpg', wide: true, portraitCenter: '222px' }
    const markup = renderToStaticMarkup(createElement(Testimonial, props))
    assert.ok(markup.includes('<style>@media (min-width: 1024px){[data-testimonial-row][data-portrait-center]{max-width:none!important;justify-content:flex-start!important;padding-left:max(0px,calc(var(--ds-portrait-center) - 2 * var(--space-4) - var(--ds-portrait-w) / 2))}}</style>'), markup)
    assert.match(markup, /<div data-testimonial-row="" data-portrait-center="" style="[^"]*--ds-portrait-center:222px;--ds-portrait-w:clamp\(208px, calc\(208px \+ \(100vw - 768px\) \* 0\.18\), 300px\)"/)
    // No portrait (/screen), nothing to line up.
    assert.doesNotMatch(renderToStaticMarkup(createElement(Testimonial, { ...props, hideImage: true })), /data-portrait-center|@media/)
  })

  it('uses more of a wide screen with `wide` (the home page): a portrait growing to 300px, a 60rem group, a 630px quote', () => {
    const markup = renderToStaticMarkup(
      createElement(Testimonial, { firstName: 'Ada', lastName: 'Lovelace', jobTitle: 'Analyst', relationship: 'client', body: 'Hi', photo: 'https://example.com/ada.jpg', wide: true }),
    )
    const grow = 'clamp(208px, calc(208px + (100vw - 768px) * 0.18), 300px)'
    assert.ok(markup.includes(`max-width:60rem"><div style="position:relative;min-width:${grow};width:${grow};height:calc(${grow} * 200 / 208)`), markup)
    assert.match(markup, /<div style="flex:1 1 320px;max-width:630px;display:flex;flex-direction:column-reverse/)
  })
})

describe('RecommendedPostCard', () => {
  it('clamps the intro to 5 lines with CSS, keeping the whole text (and its stega) in the page', () => {
    const intro = withStega('A long intro. '.repeat(40).trim(), 'intro')
    const markup = renderToStaticMarkup(createElement(RecommendedPostCard, { title: 'A post', minutes: 3, intro }))
    const paragraph = markup.match(/<p style="([^"]*)">([\s\S]*?)<\/p>/)
    assert.ok(paragraph, markup)
    assert.equal(paragraph[2], intro)
    assert.equal(stegaClean(paragraph[2]), 'A long intro. '.repeat(40).trim())
    assert.match(paragraph[1]!, /display:-webkit-box/)
    assert.match(paragraph[1]!, /-webkit-box-orient:vertical/)
    assert.match(paragraph[1]!, /-webkit-line-clamp:5/)
    assert.match(paragraph[1]!, /overflow:hidden/)
  })
})
