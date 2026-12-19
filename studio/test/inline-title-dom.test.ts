/**
 * The title at the top of the editor (components/InlineTitle.tsx, through DocumentInput) in a
 * real DOM, with Sanity's document pane context. The rules are tested in inline-title.test.ts.
 *
 * Its own file, because Node runs each test file in its own process: React's DOM must load after
 * the DOM exists, and Sanity loads it as soon as it's imported, so nothing here imports Sanity
 * (or lib/inline-title.ts, which does) before inDom.
 */
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {describe, it} from 'node:test'

import {JSDOM} from 'jsdom'
import type {ObjectMember, ValidationMarker} from 'sanity'

const require = createRequire(import.meta.url)

const field = (name: string) =>
  ({
    kind: 'field',
    name,
    key: `field-${name}`,
    field: {readOnly: false, validation: []},
  }) as unknown as ObjectMember
/** A patch without Sanity's hidden marker on it. */
const plain = (patch: unknown) => JSON.parse(JSON.stringify(patch)) as unknown
const marker = (path: string[], message: string, level: 'error' | 'warning' = 'error') =>
  ({path, message, level}) as ValidationMarker

interface Pane {
  validation: ValidationMarker[]
  onBlur: (path: string[]) => void
}

interface FormOptions {
  title?: string
  focusPath?: string[]
  readOnly?: boolean
  members?: ObjectMember[]
  pane?: Pane | null
}

interface Harness {
  /** Draws a technology tag's form through DocumentInput; returns what the form was asked to do. */
  show(options?: FormOptions): Promise<{
    patches: unknown[]
    focused: string[][]
    formMembers: () => string[]
  }>
  textarea(): HTMLTextAreaElement
  type(text: string): Promise<void>
  window: JSDOM['window']
}

async function inDom(steps: (harness: Harness) => Promise<void>) {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', {pretendToBeVisual: true})
  // A narrow screen, so DocumentInput's FocusOnOpen leaves focus mode alone.
  dom.window.matchMedia = ((query: string) =>
    ({matches: false, media: query}) as never) as typeof dom.window.matchMedia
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
  const {createRoot} = require('react-dom/client') as typeof import('react-dom/client')
  const {act, createElement} = await import('react')
  const {DocumentPaneContext} = require('sanity/_singletons') as typeof import('sanity/_singletons')
  const {ThemeProvider} = require('@sanity/ui') as typeof import('@sanity/ui')
  const {buildTheme} = require('@sanity/ui/theme') as typeof import('@sanity/ui/theme')
  const {DocumentInput} = await import('../components/DocumentInput.tsx')
  const root = createRoot(dom.window.document.getElementById('root')!)
  const textarea = () => {
    const box = dom.window.document.querySelector('[data-testid="inline-title"] textarea')
    assert.ok(box, 'the title box is drawn')
    return box as HTMLTextAreaElement
  }
  const harness: Harness = {
    window: dom.window,
    textarea,
    async show(options = {}) {
      const patches: unknown[] = []
      const focused: string[][] = []
      let rendered: ObjectMember[] = []
      const members = options.members ?? [field('title'), field('slug')]
      const props = {
        id: 'root',
        path: [],
        schemaType: {
          name: 'technology',
          type: {name: 'document'},
          fields: [
            {name: 'title', type: {jsonType: 'string'}},
            {name: 'slug', type: {jsonType: 'object'}},
          ],
        },
        members,
        value: options.title === undefined ? {} : {title: options.title},
        focusPath: options.focusPath ?? [],
        readOnly: options.readOnly,
        validation: [],
        onChange: (patch: unknown) => patches.push(patch),
        onPathFocus: (path: string[]) => focused.push(path),
        renderDefault: (formProps: {members: ObjectMember[]}) => {
          rendered = formProps.members
          return createElement('div', {'data-testid': 'form'})
        },
      }
      const form = createElement(DocumentInput, props as never)
      const pane = options.pane === undefined ? null : options.pane
      await act(async () =>
        root.render(
          createElement(
            ThemeProvider,
            {theme: buildTheme()},
            pane === null
              ? form
              : createElement(DocumentPaneContext.Provider, {value: pane as never}, form),
          ),
        ),
      )
      return {
        patches,
        focused,
        formMembers: () => rendered.map((member) => (member.kind === 'field' ? member.name : '')),
      }
    },
    async type(text) {
      const box = textarea()
      const setValue = Object.getOwnPropertyDescriptor(
        dom.window.HTMLTextAreaElement.prototype,
        'value',
      )!.set!
      await act(async () => {
        setValue.call(box, text)
        box.dispatchEvent(new dom.window.Event('input', {bubbles: true}))
      })
    },
  }
  try {
    await steps(harness)
  } finally {
    await act(async () => root.unmount())
    Object.assign(globals, saved)
    dom.window.close()
  }
}

describe('the title at the top of the editor', () => {
  it('shows the title, and the form without its Title field', async () => {
    await inDom(async ({show, textarea}) => {
      const {formMembers} = await show({title: 'My post'})
      assert.equal(textarea().value, 'My post')
      assert.equal(textarea().getAttribute('aria-label'), 'Title')
      assert.equal(textarea().placeholder, 'Untitled')
      assert.deepEqual(formMembers(), ['slug'])
    })
  })

  it('saves what is typed, and removes the title when emptied', async () => {
    await inDom(async ({show, type}) => {
      const {patches} = await show({title: 'My post'})
      await type('My new post')
      await type('')
      assert.deepEqual(patches.map(plain), [
        {type: 'set', path: ['title'], value: 'My new post'},
        {type: 'unset', path: ['title']},
      ])
    })
  })

  it('leaves the box on Enter instead of starting a new line', async () => {
    await inDom(async ({show, textarea, window}) => {
      await show({title: 'My post'})
      textarea().focus()
      const enter = new window.KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      })
      textarea().dispatchEvent(enter)
      assert.equal(enter.defaultPrevented, true)
      assert.notEqual(window.document.activeElement, textarea())
    })
  })

  it('tells Sanity when it is being edited, and takes the cursor when Sanity asks', async () => {
    await inDom(async ({show, textarea, window}) => {
      const blurred: string[][] = []
      const pane = {validation: [], onBlur: (path: string[]) => blurred.push(path)}
      const {focused} = await show({title: 'My post', pane})
      textarea().focus()
      assert.deepEqual(focused, [['title']])
      textarea().blur()
      assert.deepEqual(blurred, [['title']])
      // Sanity's pane header and validation list put the cursor in the title.
      await show({title: 'My post', pane, focusPath: ['title']})
      assert.equal(window.document.activeElement, textarea())
    })
  })

  it("shows the title's validation from any tab", async () => {
    await inDom(async ({show, window}) => {
      const pane = {
        validation: [marker(['title'], 'Required'), marker(['slug'], 'Slug required')],
        onBlur: () => undefined,
      }
      // On another tab, the form has no Title field to carry the message.
      await show({pane, members: [field('slug')]})
      const messages = [
        ...window.document.querySelectorAll('[data-testid="inline-title-validation"]'),
      ].map((element) => element.textContent)
      assert.deepEqual(messages, ['Required'])
    })
  })

  it('cannot be changed in a read-only document', async () => {
    await inDom(async ({show, textarea}) => {
      await show({title: 'My post', readOnly: true})
      assert.equal(textarea().readOnly, true)
    })
  })
})
