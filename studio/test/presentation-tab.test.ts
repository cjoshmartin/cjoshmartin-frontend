/**
 * The Presentation tab follows the open document: with a post, project or other page open, the
 * tab opens Presentation on that page instead of the site's home page (lib/presentation-tab.ts).
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {describe, it} from 'node:test'

import type {DocumentLocationResolverObject, DocumentLocationsState} from 'sanity/presentation'

import {
  firstLocationHref,
  isPlainClick,
  isToolPath,
  openDocumentId,
  presentationIntentParams,
} from '../lib/presentation-tab.ts'
import {locationResolvers} from '../presentation/resolve.ts'

const PLAIN = {button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false}

function resolverHref(type: string, doc: Record<string, unknown>): string | undefined {
  const resolver = locationResolvers[type] as DocumentLocationResolverObject
  const state = ('resolve' in resolver ? resolver.resolve(doc) : resolver) as DocumentLocationsState
  return firstLocationHref(state)
}

describe('Presentation tab follows the open document', () => {
  it('finds the document open in Structure, by an intent link or through the lists', () => {
    // Opened by an intent link (search, "Open in Structure"): Sanity's `__edit__` pane.
    assert.equal(
      openDocumentId({tool: 'structure', structure: {panes: [[{id: '__edit__blogPost-19', params: {type: 'blogPost'}}]]}}),
      'blogPost-19',
    )
    // Opened through Content → Blog posts: the last pane is the document.
    assert.equal(
      openDocumentId({tool: 'structure', structure: {panes: [[{id: 'content'}], [{id: 'blogPost'}], [{id: 'blogPost-19'}]]}}),
      'blogPost-19',
    )
  })

  it('finds no document when none is open', () => {
    assert.equal(openDocumentId(undefined), undefined)
    assert.equal(openDocumentId({tool: 'structure'}), undefined)
    assert.equal(openDocumentId({tool: 'structure', structure: {panes: []}}), undefined)
    assert.equal(openDocumentId({tool: 'vision', vision: {}}), undefined)
    assert.equal(openDocumentId({tool: 'structure', structure: {panes: [[{id: '__edit__'}]]}}), undefined)
  })

  it('opens the page the "Used on" links show first', () => {
    assert.equal(resolverHref('blogPost', {title: 'BLE', slug: 'ble'}), '/blog/ble')
    assert.equal(resolverHref('project', {title: 'App', slug: 'app'}), '/projects/app')
    assert.equal(resolverHref('flexPage', {title: 'About', slug: 'about'}), '/flex/about')
    assert.equal(resolverHref('homePage', {}), '/')
    // A post without a slug has no page of its own: the blog index is its first link.
    assert.equal(resolverHref('blogPost', {title: 'Draft'}), '/blog')
    // A flex page without a slug has no links: Sanity's own tab.
    assert.equal(resolverHref('flexPage', {title: 'Draft'}), undefined)
    assert.equal(firstLocationHref(null), undefined)
  })

  it('opens Presentation as the "Used on" links do', () => {
    assert.deepEqual(presentationIntentParams({id: 'blogPost-19', type: 'blogPost'}, '/blog/ble', 'presentation'), {
      id: 'blogPost-19',
      type: 'blogPost',
      mode: 'presentation',
      presentation: 'presentation',
      preview: '/blog/ble',
    })
  })

  it('takes over plain clicks on the Presentation tab only', () => {
    assert.equal(isPlainClick(PLAIN), true)
    assert.equal(isPlainClick({...PLAIN, metaKey: true}), false)
    assert.equal(isPlainClick({...PLAIN, ctrlKey: true}), false)
    assert.equal(isPlainClick({...PLAIN, shiftKey: true}), false)
    assert.equal(isPlainClick({...PLAIN, button: 1}), false)

    assert.equal(isToolPath('/production/presentation', '/production/presentation'), true)
    // Where Presentation was last: a page inside the tool.
    assert.equal(isToolPath('/production/presentation/blogPost/blogPost-19', '/production/presentation'), true)
    assert.equal(isToolPath('/production/presentation/', '/production/presentation'), true)
    assert.equal(isToolPath('/production/structure', '/production/presentation'), false)
    assert.equal(isToolPath('/production/presentations', '/production/presentation'), false)
    assert.equal(isToolPath('/production/presentation', ''), false)
  })

  it('is wired into the top bar and the drawer', () => {
    const source = readFileSync(new URL('../components/navbar/ToolTabs.tsx', import.meta.url), 'utf8')
    assert.match(source, /usePresentationTarget\(\)/)
    assert.match(source, /onClickCapture=\{openTargetInPresentation\}/)
    assert.match(source, /router\.navigateIntent\('edit', target\.params\)/)
  })
})
