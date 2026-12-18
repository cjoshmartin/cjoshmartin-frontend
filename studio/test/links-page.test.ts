/**
 * Editing on the Links page (REP-280), clicked and typed in a real DOM: add, cancel, a refused
 * address, a change made in another tab, deleting, and groups.
 *
 * Its own file, because Node runs each test file in its own process: React's DOM must load after
 * the DOM exists, and test/links.test.ts loads the Studio config, which loads React's DOM first.
 */
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {describe, it} from 'node:test'

import {JSDOM} from 'jsdom'
import {act, createElement, type ReactNode} from 'react'

import {LinksPage, type LinksPageProps} from '../components/links/LinksPage.tsx'
import type {LinksState} from '../components/links/useLinksDocument.ts'
import {initialLinksDocument, type LinkGroup, LINKS_TEXT, type SaveOutcome} from '../lib/links.ts'

const ready = (groups: LinkGroup[] = initialLinksDocument().groups, rev = 'r1'): LinksState => ({
  status: 'ready',
  document: {...initialLinksDocument(), _rev: rev, groups},
})

const noSave = () => Promise.resolve<SaveOutcome>({result: 'saved', rev: 'r2'})

function page(props: Partial<LinksPageProps>) {
  return createElement(LinksPage, {
    state: ready(),
    onRetry: () => undefined,
    onSave: noSave,
    canEdit: true,
    origin: 'http://localhost:3334',
    ...props,
  })
}

/** Draws the page in a real DOM, so clicks and typing run React's handlers. */
async function inDom(node: ReactNode, steps: (dom: Document, window: JSDOM['window']) => Promise<void>) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {pretendToBeVisual: true})
  const globals = globalThis as Record<string, unknown>
  const saved = Object.fromEntries(['window', 'document', 'HTMLElement', 'Element', 'Node'].map((key) => [key, globals[key]]))
  Object.assign(globals, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element,
    Node: dom.window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  const {createRoot} = createRequire(import.meta.url)('react-dom/client') as typeof import('react-dom/client')
  const container = dom.window.document.getElementById('root')!
  const root = createRoot(container)
  try {
    await act(async () => root.render(node))
    await steps(dom.window.document, dom.window)
  } finally {
    await act(async () => root.unmount())
    Object.assign(globals, saved)
    dom.window.close()
  }
}

function button(document: Document, name: string): HTMLButtonElement {
  const found = [...document.querySelectorAll('button')].find(
    (candidate) => candidate.getAttribute('aria-label') === name || candidate.textContent === name,
  )
  assert.ok(found, `no button ${name}`)
  return found as HTMLButtonElement
}

async function click(element: Element) {
  await act(async () => {
    element.dispatchEvent(new element.ownerDocument.defaultView!.MouseEvent('click', {bubbles: true}))
  })
}

async function type(window: JSDOM['window'], input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new window.Event('input', {bubbles: true}))
  })
}

function field(document: Document, label: string): HTMLInputElement {
  const found = [...document.querySelectorAll('label')].find((candidate) => candidate.textContent === label)
  assert.ok(found, `no field ${label}`)
  return document.getElementById(found.htmlFor) as HTMLInputElement
}

async function submit(document: Document) {
  await act(async () => {
    const form = document.querySelector('form')!
    form.dispatchEvent(new document.defaultView!.Event('submit', {bubbles: true, cancelable: true}))
  })
}

describe('editing in the page', () => {
  it('adds a link with + Add link and Save', async () => {
    const saves: Array<{groups: LinkGroup[]; rev: string | undefined}> = []
    const onSave = (groups: LinkGroup[], rev: string | undefined) => {
      saves.push({groups, rev})
      return Promise.resolve<SaveOutcome>({result: 'saved', rev: 'r2'})
    }
    await inDom(page({initialEditing: true, onSave}), async (document, window) => {
      await click(button(document, 'Add a link to Site'))
      // Password managers leave these fields alone, so no pop-up covers the form.
      for (const label of ['Title', 'Address']) {
        const input = field(document, label)
        assert.equal(input.getAttribute('autocomplete'), 'off', label)
        assert.equal(input.getAttribute('data-1p-ignore'), 'true', label)
        assert.equal(input.getAttribute('data-lpignore'), 'true', label)
        assert.equal(input.getAttribute('data-form-type'), 'other', label)
      }
      await type(window, field(document, 'Title'), 'REP-280 test')
      await type(window, field(document, 'Address'), 'https://example.com')
      await submit(document)
      assert.equal(saves.length, 1)
      assert.equal(saves[0]!.rev, 'r1')
      const site = saves[0]!.groups.find((group) => group._key === 'site')!
      assert.deepEqual(
        {title: site.links.at(-1)!.title, url: site.links.at(-1)!.url, newTab: site.links.at(-1)!.newTab},
        {title: 'REP-280 test', url: 'https://example.com', newTab: true},
      )
      assert.equal(document.querySelector('form'), null, 'the form closes')
      assert.ok(document.body.textContent!.includes('REP-280 test'))
    })
  })

  it('keeps the old title after Cancel, and saves nothing', async () => {
    let saved = 0
    const onSave = () => {
      saved++
      return noSave()
    }
    await inDom(page({initialEditing: true, onSave}), async (document, window) => {
      await click(button(document, 'Edit the link Blog'))
      await type(window, field(document, 'Title'), 'Writing')
      await click(button(document, 'Cancel'))
      assert.equal(saved, 0)
      assert.equal(document.querySelector('form'), null)
      assert.ok(button(document, 'Edit the link Blog'))
      assert.ok(!document.body.textContent!.includes('Writing'))
    })
  })

  it('refuses the address "hello" with a clear message, and saves nothing', async () => {
    let saved = 0
    await inDom(page({initialEditing: true, onSave: () => (saved++, noSave())}), async (document, window) => {
      await click(button(document, 'Add a link to Site'))
      await type(window, field(document, 'Title'), 'Hello')
      await type(window, field(document, 'Address'), 'hello')
      await submit(document)
      assert.equal(saved, 0)
      assert.ok(document.body.textContent!.includes('Enter a full address that starts with https://'))
      assert.equal(field(document, 'Address').getAttribute('aria-invalid'), 'true')
    })
  })

  it('keeps what you typed when another tab changed the links first', async () => {
    const onSave = () => Promise.resolve<SaveOutcome>({result: 'conflict'})
    await inDom(page({initialEditing: true, onSave}), async (document, window) => {
      await click(button(document, 'Edit the link Blog'))
      await type(window, field(document, 'Title'), 'Writing')
      await submit(document)
      assert.ok(document.querySelector('[role="alert"]')!.textContent!.includes('changed in another tab'))
      assert.equal(field(document, 'Title').value, 'Writing', 'the form stays open with your text')
    })
  })

  it('deletes a link right away', async () => {
    const saves: LinkGroup[][] = []
    await inDom(
      page({initialEditing: true, onSave: (groups) => (saves.push(groups), noSave())}),
      async (document) => {
        await click(button(document, 'Delete the link Home'))
        assert.equal(saves.length, 1)
        assert.ok(!saves[0]![0]!.links.some((link) => link._key === 'home'))
      },
    )
  })

  it('asks before deleting a group that has links, and saves only after the answer', async () => {
    const saves: LinkGroup[][] = []
    await inDom(
      page({initialEditing: true, onSave: (groups) => (saves.push(groups), noSave())}),
      async (document) => {
        await click(button(document, 'Delete the group Studio'))
        assert.equal(saves.length, 0)
        assert.ok(document.body.textContent!.includes('Delete “Studio” and its 3 links?'))
        await click(button(document, 'Delete group'))
        assert.equal(saves.length, 1)
        assert.ok(!saves[0]!.some((group) => group._key === 'studio'))
      },
    )
  })

  it('adds a group, then renames it', async () => {
    const saves: LinkGroup[][] = []
    await inDom(
      page({initialEditing: true, onSave: (groups) => (saves.push(groups), noSave())}),
      async (document, window) => {
        await click(button(document, LINKS_TEXT.addGroup))
        assert.equal(saves[0]!.at(-1)!.title, 'New group')
        await type(window, field(document, 'Group title'), 'REP-280 group')
        await submit(document)
        assert.equal(saves[1]!.at(-1)!.title, 'REP-280 group')
      },
    )
  })
})
