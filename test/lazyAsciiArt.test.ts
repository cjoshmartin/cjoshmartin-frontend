/**
 * The home page's portraits load one at a time (app/components/Testimonial/lazyAsciiArt.ts): the
 * rotation list carries no art, and the browser fetches each portrait from
 * /api/testimonials/<id>/ascii-art.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { parseAsciiArt, type AsciiArt } from '../app/components/Testimonial/asciiArt.ts'
import {
  asciiArtPath,
  createAsciiArtLoader,
  isTestimonialId,
  withoutAsciiArt,
  type AsciiArtResponse,
} from '../app/components/Testimonial/lazyAsciiArt.ts'
import type { TestimonialView } from '../app/components/Testimonial/testimonialView.ts'

function art(markup: string): AsciiArt {
  const parsed = parseAsciiArt(markup)
  assert.ok(parsed.ok)
  return parsed.art
}

const ART = art('<span><span style="color: #373737">:</span><br/><span style="color: #dad3dc">&amp;</span></span>')
const OTHER_ART = art('<span style="color: #ffffff">#</span>')

const VIEW: TestimonialView = {
  key: 'testimonial-1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'Analyst',
  relationship: 'worked together on the engine',
  link: 'https://example.com/ada',
  body: 'Josh made the numbers sing.',
  asciiArt: ART,
  imageUrl: 'https://cdn.example.com/ada.jpg',
  imageAlt: 'Ada at her desk',
}

/** A fetch that answers from `responses` (by URL) and records every URL it is asked for. */
function fakeFetch(responses: Record<string, () => Response | Promise<Response>>) {
  const requested: string[] = []
  const fetchArt = (async (input: string | URL | Request) => {
    const url = String(input)
    requested.push(url)
    const respond = responses[url]
    if (!respond) {
      throw new Error(`unexpected request: ${url}`)
    }
    return respond()
  }) as typeof fetch
  return { fetchArt, requested }
}

function artResponse(asciiArt: AsciiArt | null): Response {
  const body: AsciiArtResponse = { asciiArt }
  return Response.json(body)
}

describe('withoutAsciiArt', () => {
  it('keeps every field but the art', () => {
    const summary = withoutAsciiArt(VIEW)
    assert.ok(!('asciiArt' in summary))
    const { asciiArt, ...rest } = VIEW
    assert.ok(asciiArt)
    assert.deepEqual(summary, rest)
  })

  it('leaves no art in the rotation list the home page sends', () => {
    const sent = JSON.stringify([VIEW, { ...VIEW, key: 'testimonial-2', asciiArt: OTHER_ART }].map(withoutAsciiArt))
    assert.ok(!sent.includes('asciiArt'), sent)
    assert.ok(!sent.includes('#373737'), sent)
  })
})

describe('isTestimonialId and asciiArtPath', () => {
  it('accepts Sanity document ids', () => {
    for (const id of ['testimonial-1', 'b42f36f0-3d4b-4253-9f5a-d79502b6455c', 'wagtail.testimonial.12', '_x']) {
      assert.equal(isTestimonialId(id), true, id)
    }
  })

  it('rejects anything else', () => {
    for (const id of ['', '-leading-dash', 'has space', 'a/b', '"quote"', 'x'.repeat(129)]) {
      assert.equal(isTestimonialId(id), false, id)
    }
  })

  it('builds the API path with the id encoded', () => {
    assert.equal(asciiArtPath('testimonial-1'), '/api/testimonials/testimonial-1/ascii-art')
    assert.equal(asciiArtPath('a/b?c'), '/api/testimonials/a%2Fb%3Fc/ascii-art')
  })
})

describe('createAsciiArtLoader', () => {
  it('returns the portraits the page already has without a request', async () => {
    const { fetchArt, requested } = fakeFetch({})
    const load = createAsciiArtLoader({ 'testimonial-1': ART, 'no-art': null }, fetchArt)
    assert.deepEqual(await load('testimonial-1'), ART)
    assert.equal(await load('no-art'), null)
    assert.deepEqual(requested, [])
  })

  it('fetches a portrait from the API once, however often it is asked for', async () => {
    const { fetchArt, requested } = fakeFetch({ '/api/testimonials/testimonial-2/ascii-art': () => artResponse(OTHER_ART) })
    const load = createAsciiArtLoader({}, fetchArt)
    const [first, second] = await Promise.all([load('testimonial-2'), load('testimonial-2')])
    assert.deepEqual(first, OTHER_ART)
    assert.deepEqual(second, OTHER_ART)
    assert.deepEqual(await load('testimonial-2'), OTHER_ART)
    assert.deepEqual(requested, ['/api/testimonials/testimonial-2/ascii-art'])
  })

  it('remembers a testimonial with no art', async () => {
    const { fetchArt, requested } = fakeFetch({ '/api/testimonials/plain/ascii-art': () => artResponse(null) })
    const load = createAsciiArtLoader({}, fetchArt)
    assert.equal(await load('plain'), null)
    assert.equal(await load('plain'), null)
    assert.equal(requested.length, 1)
  })

  it('shows the card without art when the request fails, and tries again next time', async (t) => {
    t.mock.method(console, 'warn', () => {})
    let calls = 0
    const { fetchArt, requested } = fakeFetch({
      '/api/testimonials/flaky/ascii-art': () => {
        calls += 1
        if (calls === 1) {
          throw new TypeError('network down')
        }
        if (calls === 2) {
          return Response.json({ error: 'No testimonial has this id' }, { status: 404 })
        }
        return artResponse(OTHER_ART)
      },
    })
    const load = createAsciiArtLoader({}, fetchArt)
    assert.equal(await load('flaky'), null)
    assert.equal(await load('flaky'), null)
    assert.deepEqual(await load('flaky'), OTHER_ART)
    assert.equal(requested.length, 3)
  })
})
