/**
 * Opening a document turns on Sanity's focus mode, so the editor takes the whole width
 * (REP-240 follow-up). Run in a real DOM with Sanity's document pane context, plus checks that
 * the installed Sanity still has what the component relies on.
 *
 * Its own file, because Node runs each test file in its own process: React's DOM must load after
 * the DOM exists, and Sanity loads it as soon as it's imported, so Sanity is loaded inside inDom.
 */
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {describe, it} from 'node:test'

import {JSDOM} from 'jsdom'

import {FOCUS_MEDIA_QUERY, shouldFocus} from '../lib/editor-focus.ts'

interface PaneValue {
  paneKey: string
  maximized: boolean
  onSetMaximizedPane?: () => void
}

interface Harness {
  /** Draws a document's form in a pane with these values, or with no pane at all (null). */
  show(pane: PaneValue | null): Promise<void>
  /** Closes the form (as closing the document does). */
  close(): Promise<void>
}

/**
 * Draws FocusOnOpen in a real DOM, inside Sanity's document pane context. `wide` is the answer
 * of the screen-width media query.
 */
async function inDom(wide: boolean, steps: (harness: Harness) => Promise<void>) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {pretendToBeVisual: true})
  const queries: string[] = []
  dom.window.matchMedia = ((query: string) => {
    queries.push(query)
    return {matches: wide, media: query} as MediaQueryList
  }) as typeof dom.window.matchMedia
  const globals = globalThis as Record<string, unknown>
  const keys = ['window', 'document', 'HTMLElement', 'Element', 'Node']
  const saved = Object.fromEntries(keys.map((key) => [key, globals[key]]))
  Object.assign(globals, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element,
    Node: dom.window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  const require = createRequire(import.meta.url)
  const {createRoot} = require('react-dom/client') as typeof import('react-dom/client')
  const {act, createElement} = await import('react')
  // Loaded with require, as tsx loads the component's own imports (this package isn't an ES
  // module), so both use the same copy of Sanity's context.
  const {DocumentPaneContext} = require('sanity/_singletons') as typeof import('sanity/_singletons')
  const {FocusOnOpen} = await import('../components/EditorFocus.tsx')
  const root = createRoot(dom.window.document.getElementById('root')!)
  const harness: Harness = {
    async show(pane) {
      const form = createElement(FocusOnOpen)
      await act(async () =>
        root.render(
          pane === null
            ? form
            : createElement(DocumentPaneContext.Provider, {value: pane as never}, form),
        ),
      )
    },
    async close() {
      await act(async () => root.render(null))
    },
  }
  try {
    await steps(harness)
    if (queries.length > 0) assert.ok(queries.every((query) => query === FOCUS_MEDIA_QUERY))
  } finally {
    await act(async () => root.unmount())
    Object.assign(globals, saved)
    dom.window.close()
  }
}

function counter() {
  const toggle = () => {
    toggle.calls += 1
  }
  toggle.calls = 0
  return toggle
}

describe('focus mode when a document opens', () => {
  it('is turned on only on a wide screen, where Structure offers it, when not on already', () => {
    const open = {canFocus: true, maximized: false, wide: true}
    assert.equal(shouldFocus(open), true)
    assert.equal(shouldFocus({...open, canFocus: false}), false, 'Presentation has no focus mode')
    assert.equal(shouldFocus({...open, maximized: true}), false, 'already in focus mode')
    assert.equal(shouldFocus({...open, wide: false}), false, 'phones show one pane already')
  })

  it('turns focus mode on once when a document opens', async () => {
    await inDom(true, async ({show}) => {
      const toggle = counter()
      await show({paneKey: 'blogPost-1', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 1)
      // Sanity draws the pane again in focus mode.
      await show({paneKey: 'blogPost-1', maximized: true, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 1)
    })
  })

  it('stays off after Josh leaves focus mode, until another document opens', async () => {
    await inDom(true, async ({show}) => {
      const toggle = counter()
      await show({paneKey: 'blogPost-2', maximized: false, onSetMaximizedPane: toggle})
      await show({paneKey: 'blogPost-2', maximized: true, onSetMaximizedPane: toggle})
      // "Exit focus mode": the same document, no longer maximized.
      await show({paneKey: 'blogPost-2', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 1, 'focus mode does not come straight back')
      // Another document opened from the list.
      await show({paneKey: 'project-3', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 2)
    })
  })

  it('turns on again when a closed document is opened again', async () => {
    await inDom(true, async ({show, close}) => {
      const toggle = counter()
      await show({paneKey: 'blogPost-4', maximized: false, onSetMaximizedPane: toggle})
      await close()
      await show({paneKey: 'blogPost-4', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 2)
    })
  })

  it('leaves a document that opened in focus mode alone', async () => {
    await inDom(true, async ({show}) => {
      const toggle = counter()
      await show({paneKey: 'blogPost-5', maximized: true, onSetMaximizedPane: toggle})
      await show({paneKey: 'blogPost-5', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 0)
    })
  })

  it('does nothing on a phone', async () => {
    await inDom(false, async ({show}) => {
      const toggle = counter()
      await show({paneKey: 'blogPost-6', maximized: false, onSetMaximizedPane: toggle})
      assert.equal(toggle.calls, 0)
    })
  })

  it('does nothing where there is no focus mode or no document pane', async () => {
    await inDom(true, async ({show}) => {
      // Presentation's document panel has no focus toggle.
      await show({paneKey: 'blogPost-7', maximized: false})
      // A form outside a document pane: no error.
      await show(null)
    })
  })
})

describe('the Studio uses it', () => {
  it("in every document's form, next to the video watcher", async () => {
    const source = readFileSync(join(import.meta.dirname, '../components/DocumentInput.tsx'), 'utf8')
    assert.match(source, /<FocusOnOpen \/>/)
    assert.match(source, /<VideoConversionDocumentInput \{\.\.\.formProps\} \/>/)
    const config = readFileSync(join(import.meta.dirname, '../sanity.config.ts'), 'utf8')
    assert.match(config, /form: \{\s*components: \{input: DocumentInput\}/)
  })

  it('relies on focus mode values that Sanity still gives a document pane', () => {
    const lib = join(import.meta.dirname, '../node_modules/sanity/lib')
    const types = readdirSync(lib)
      .filter((name) => name.endsWith('.d.ts'))
      .map((name) => readFileSync(join(lib, name), 'utf8'))
      .join('\n')
    const context = types.match(/interface DocumentPaneContextValue\b[^{]*\{[\s\S]*?\n\}/)?.[0] ?? ''
    assert.ok(context, 'Sanity no longer has DocumentPaneContextValue')
    assert.match(context, /\bonSetMaximizedPane\?: \(\) => void;/)
    assert.match(context, /\bmaximized: boolean;/)
    assert.match(context, /\bpaneKey: string;/)
    assert.match(types, /declare function useDocumentPane\(\): DocumentPaneContextValue;/)
  })
})
