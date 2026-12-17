/**
 * The sidebar split by audience (REP-237): its groups and lists, their sort orders, the templates
 * that give new documents their audience, and which list opens a document.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {evaluate, parse} from 'groq-js'
import {createElement, type ReactNode} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {ThemeProvider} from '@sanity/ui'

import {ContentListView, SortButton} from '../components/lists/ContentList.tsx'
import {
  COMPACT_HEADER_WIDTH,
  headerActions,
  isCompactHeader,
} from '../components/lists/PaneHeaderSlot.tsx'
import {audienceListClaims, buildAudienceMap, typeListClaims} from '../lib/audience-index.ts'
import {
  CONTENT_LISTS,
  createLabel,
  DEVELOPER_LISTS,
  emptyDetail,
  emptyMessage,
  initialSort,
  LIST_QUERY,
  type ListDocument,
  listRows,
  MAKER_LISTS,
  mergeDrafts,
  PEOPLE_LIST,
  sortRows,
} from '../lib/content-lists.ts'
import {liveQuery, type LiveQueryClient} from '../lib/live-query.ts'
import {groupRows, sidebarGroupCss} from '../structure/groups.ts'
import {structure} from '../structure/index.ts'
import {
  AUDIENCE_TEMPLATES,
  CREATE_MENU,
  newDocumentOptions,
  templates,
} from '../structure/templates.ts'
import {studioTheme} from '../theme/theme.ts'

const noop = () => undefined

/** A node of the sidebar, as the stand-in StructureBuilder below records it. */
interface Node {
  kind: string
  calls: Record<string, unknown[]>
}

/**
 * Builds the sidebar with a stand-in for Sanity's StructureBuilder that records every call, so the
 * sidebar can be read back without a running Studio.
 */
function buildSidebar() {
  const nodes: Node[] = []
  const S = new Proxy(
    {},
    {
      get: (_, kind: string) => () => {
        const node: Node = {kind, calls: {}}
        nodes.push(node)
        const chain: unknown = new Proxy(node, {
          get(target, prop) {
            if (prop === 'kind' || prop === 'calls') return target[prop]
            return (...args: unknown[]) => {
              target.calls[prop as string] = args
              return chain
            }
          },
        })
        return chain
      },
    },
  )
  const client = {
    // Never answers: the sidebar doesn't wait for the audience index.
    fetch: () => new Promise(noop),
    listen: () => ({subscribe: () => ({unsubscribe: noop})}),
  }
  const root = structure(
    S as never,
    {
      projectId: 'test',
      dataset: `sidebar-${Math.random()}`,
      getClient: () => client,
    } as never,
  ) as unknown as Node
  return root
}

function itemsOf(list: Node): Node[] {
  return (list.calls.items?.[0] as Node[]) ?? []
}

function label(node: Node): string {
  const title = node.calls.title?.[0] as string
  return node.kind === 'divider' ? `— ${title}` : title
}

describe('sidebar', () => {
  const root = buildSidebar()
  const items = itemsOf(root)

  it('has three titled groups with their items, in order', () => {
    assert.deepEqual(items.map(label), [
      '— Developer content',
      'Blog posts',
      'Projects',
      'Services',
      '— Maker content',
      'Blog posts',
      'Projects',
      'Services',
      '— Shared',
      'Home',
      'Site settings',
      'People',
      'Testimonials',
      'Tags',
      'Redirects',
      'Flex pages',
    ])
  })

  it('styles the group titles at the rows where they are', () => {
    const dividers = items.flatMap((node, row) => (node.kind === 'divider' ? [row] : []))
    assert.deepEqual(groupRows(), dividers)
    const css = sidebarGroupCss()
    for (const row of dividers) assert.match(css, new RegExp(`li\\[data-index="${row}"\\]`))
    assert.equal(css.match(/mask: url\("data:image\/svg\+xml,/g)?.length, 3)
  })

  it('gives every list a stable ID', () => {
    const ids = items.filter((node) => node.calls.id).map((node) => node.calls.id![0])
    assert.deepEqual(ids, [
      'developer-blog-posts',
      'developer-projects',
      'developer-services',
      'maker-blog-posts',
      'maker-projects',
      'maker-services',
      'people',
      'testimonials',
      'tags',
      'redirects',
      'flex-pages',
    ])
  })

  it('opens each list as a pane titled with its audience, with a + for its template', () => {
    const pane = items[5]!.calls.child![0] as Node
    assert.equal(pane.kind, 'component')
    assert.equal(pane.calls.id![0], 'maker-blog-posts')
    assert.equal(pane.calls.title![0], 'Blog posts · Maker')
    const [create] = pane.calls.menuItems![0] as Node[]
    assert.deepEqual(create!.calls.intent![0], {
      type: 'create',
      params: {type: 'blogPost', template: 'blogPost-maker'},
    })
    assert.equal(create!.calls.title![0], 'New Maker blog post')
  })

  it('shows a live count on both Tags lists', () => {
    const tags = itemsOf(items.find((node) => label(node) === 'Tags')!.calls.child![0] as Node)
    assert.deepEqual(tags.map(label), ['Mediums', 'Technologies'])
    for (const [node, type] of [
      [tags[0]!, 'medium'],
      [tags[1]!, 'technology'],
    ] as const) {
      assert.ok(node.calls.showCount, `${type} shows a count`)
      assert.equal(node.calls.schemaType![0], type)
      const child = node.calls.child![0] as Record<symbol, string>
      assert.equal(child[Symbol.for('sanity.structureBuilder.defaultDocumentTypeChild')], type)
    }
  })
})

describe('list sort orders', () => {
  const firstSort = Object.fromEntries(CONTENT_LISTS.map((spec) => [spec.id, spec.sorts[0]!.key]))

  it('starts blog posts and projects newest first, by title or last edited otherwise', () => {
    assert.deepEqual(firstSort, {
      'developer-blog-posts': 'dateDesc',
      'developer-projects': 'dateDesc',
      'developer-services': 'titleAsc',
      'maker-blog-posts': 'dateDesc',
      'maker-projects': 'dateDesc',
      'maker-services': 'titleAsc',
      people: 'editedDesc',
      testimonials: 'editedDesc',
      redirects: 'editedDesc',
      'flex-pages': 'titleAsc',
      mediums: 'titleAsc',
      technologies: 'titleAsc',
    })
  })

  it('uses the order the browser remembers, if the list offers it', () => {
    const projects = DEVELOPER_LISTS[1]!
    assert.equal(initialSort(projects, 'titleAsc'), 'titleAsc')
    assert.equal(initialSort(projects, 'nonsense'), 'dateDesc')
    assert.equal(initialSort(projects, null), 'dateDesc')
  })

  it('sorts by date both ways, by title and by last edit; rows without a date go last', () => {
    const rows = mergeDrafts([
      {_id: 'a', _type: 'project', title: 'Beta', date: '2024-01-01', _updatedAt: '2026-01-03'},
      {_id: 'b', _type: 'project', title: 'alpha', date: '2025-01-01', _updatedAt: '2026-01-01'},
      {_id: 'c', _type: 'project', title: 'Gamma', _updatedAt: '2026-01-02'},
    ])
    const ids = (key: Parameters<typeof sortRows>[1]) => sortRows(rows, key).map((row) => row.id)
    assert.deepEqual(ids('dateDesc'), ['b', 'a', 'c'])
    assert.deepEqual(ids('dateAsc'), ['a', 'b', 'c'])
    assert.deepEqual(ids('titleAsc'), ['b', 'a', 'c'])
    assert.deepEqual(ids('editedDesc'), ['a', 'c', 'b'])
  })

  it('sorts people and testimonials by name and redirects by source', () => {
    const rows = mergeDrafts([
      {_id: 'p1', _type: 'person', firstName: 'Zed', lastName: 'Ant'},
      {_id: 'p2', _type: 'person', firstName: 'Amy', lastName: 'Zoo'},
      {_id: 'r1', _type: 'redirect', source: '/b'},
      {_id: 'r2', _type: 'redirect', source: '/a'},
    ])
    assert.deepEqual(
      sortRows(rows, 'titleAsc').map((row) => row.id),
      ['r2', 'r1', 'p2', 'p1'],
    )
  })
})

describe('list query', () => {
  const dataset: ListDocument[] = [
    {_id: 'dev-1', _type: 'blogPost', title: 'Dev post', audience: 'DEV', date: '2026-01-01'},
    {_id: 'mak-1', _type: 'blogPost', title: 'Maker post', audience: 'MAK', date: '2026-02-01'},
    // A published Developer post whose draft moved it to Maker.
    {_id: 'moved', _type: 'blogPost', title: 'Moved', audience: 'DEV', date: '2026-03-01'},
    {_id: 'drafts.moved', _type: 'blogPost', title: 'Moved', audience: 'MAK', date: '2026-03-01'},
    // A new draft, never published.
    {_id: 'drafts.new', _type: 'blogPost', title: 'New', audience: 'MAK'},
    // A release version and another type stay out.
    {_id: 'versions.r1.dev-1', _type: 'blogPost', title: 'Dev post', audience: 'MAK'},
    {_id: 'project-1', _type: 'project', title: 'A project', audience: 'MAK'},
  ]

  async function run(audience: 'DEV' | 'MAK') {
    const result = await evaluate(parse(LIST_QUERY), {dataset, params: {type: 'blogPost'}})
    const documents = (await result.get()) as ListDocument[]
    return listRows(documents, {audience}, 'dateDesc')
  }

  it('splits Developer and Maker, with drafts and without release versions', async () => {
    assert.deepEqual(
      (await run('DEV')).map((row) => row.id),
      ['dev-1'],
    )
    assert.deepEqual(
      (await run('MAK')).map((row) => row.id),
      ['moved', 'mak-1', 'new'],
    )
  })

  it('keeps the draft and published copies of a row for its status', async () => {
    const moved = (await run('MAK')).find((row) => row.id === 'moved')!
    assert.equal(moved.draft?._id, 'drafts.moved')
    assert.equal(moved.published?._id, 'moved')
    assert.equal(moved.value._id, 'drafts.moved')
  })
})

describe('templates', () => {
  it('has one template per type and audience, setting the audience', () => {
    assert.deepEqual(
      AUDIENCE_TEMPLATES.map(({id, title, schemaType, value}) => [id, title, schemaType, value]),
      [
        ['blogPost-developer', 'Blog post · Developer', 'blogPost', {audience: 'DEV'}],
        ['blogPost-maker', 'Blog post · Maker', 'blogPost', {audience: 'MAK'}],
        ['project-developer', 'Project · Developer', 'project', {audience: 'DEV'}],
        ['project-maker', 'Project · Maker', 'project', {audience: 'MAK'}],
        ['service-developer', 'Service · Developer', 'service', {audience: 'DEV'}],
        ['service-maker', 'Service · Maker', 'service', {audience: 'MAK'}],
      ],
    )
  })

  it("replaces Sanity's template of each audience type and keeps the others", () => {
    const prev = ['blogPost', 'project', 'service', 'person', 'flexPage'].map((id) => ({
      id,
      title: id,
      schemaType: id,
      value: {},
    }))
    const ids = (templates as (p: typeof prev, c: never) => typeof prev)(prev, {} as never).map(
      (template) => template.id,
    )
    assert.deepEqual(ids, ['person', 'flexPage', ...AUDIENCE_TEMPLATES.map((t) => t.id)])
  })

  it('lists the 12 create menu entries in order, without Home and Site settings', () => {
    const prev = [
      'homePage',
      'redirect',
      'technology',
      'medium',
      'testimonial',
      'person',
      'flexPage',
      ...AUDIENCE_TEMPLATES.map((t) => t.id).reverse(),
      'siteSettings',
    ].map((templateId) => ({templateId, type: 'initialValueTemplateItem'}))
    const resolve = newDocumentOptions as unknown as (p: typeof prev, c: unknown) => typeof prev
    const menu = resolve(prev, {creationContext: {type: 'global'}}).map((item) => item.templateId)
    assert.equal(menu.length, 12)
    assert.deepEqual(menu, CREATE_MENU)
    assert.deepEqual(menu.slice(0, 6), [
      'blogPost-developer',
      'blogPost-maker',
      'project-developer',
      'project-maker',
      'service-developer',
      'service-maker',
    ])
    // A list's own + keeps what Sanity offers there.
    assert.equal(resolve(prev, {creationContext: {type: 'structure'}}), prev)
  })
})

describe('opening a document', () => {
  const index = {
    audienceOf: (id: string) => ({post: 'MAK', 'dev-post': 'DEV'})[id.replace(/^drafts\./, '')],
  }
  const [devPosts] = DEVELOPER_LISTS
  const [makerPosts] = MAKER_LISTS
  const claims = (list: typeof devPosts, intent: string, params: Record<string, string>) =>
    audienceListClaims({...list!, audience: list!.audience!}, index, intent, params)

  it('opens a document in the list of its own audience, and no other', () => {
    assert.equal(claims(makerPosts, 'edit', {type: 'blogPost', id: 'post'}), true)
    assert.equal(claims(devPosts, 'edit', {type: 'blogPost', id: 'post'}), false)
    assert.equal(claims(devPosts, 'edit', {type: 'blogPost', id: 'drafts.dev-post'}), true)
    assert.equal(claims(makerPosts, 'edit', {type: 'project', id: 'post'}), false)
  })

  it('opens a document the index does not know yet in no list', () => {
    assert.equal(claims(makerPosts, 'edit', {type: 'blogPost', id: 'unknown'}), false)
    assert.equal(claims(devPosts, 'edit', {type: 'blogPost', id: 'unknown'}), false)
  })

  it('creates a document in the list whose template it uses', () => {
    const create = {type: 'blogPost', template: 'blogPost-maker'}
    assert.equal(claims(makerPosts, 'create', create), true)
    assert.equal(claims(devPosts, 'create', create), false)
  })

  it('opens any document of a whole-type list', () => {
    const people = {schemaType: 'person', templateId: 'person'}
    assert.equal(typeListClaims(people, 'edit', {type: 'person'}), true)
    assert.equal(typeListClaims(people, 'create', {type: 'person'}), true)
    assert.equal(typeListClaims(people, 'edit', {type: 'testimonial'}), false)
  })

  it("indexes each document's audience, a draft's over its published copy's", () => {
    const map = buildAudienceMap([
      {_id: 'a', _type: 'project', audience: 'DEV'},
      {_id: 'drafts.a', _type: 'project', audience: 'MAK'},
      {_id: 'b', _type: 'service', audience: 'DEV'},
    ])
    assert.deepEqual(
      [...map],
      [
        ['a', 'MAK'],
        ['b', 'DEV'],
      ],
    )
  })
})

describe('liveQuery', () => {
  function fakeClient() {
    const fetches: unknown[] = []
    let emit: (() => void) | undefined
    let unsubscribed = false
    const results: unknown[] = []
    const client = {
      fetch: (query: string, params: unknown, options: unknown) => {
        fetches.push({query, params, options})
        return Promise.resolve(results.shift())
      },
      listen: () => ({
        subscribe: ({next}: {next: () => void}) => {
          emit = next
          return {
            unsubscribe: () => {
              unsubscribed = true
            },
          }
        },
      }),
    }
    return {
      client: client as unknown as LiveQueryClient,
      fetches,
      results,
      change: () => emit?.(),
      unsubscribed: () => unsubscribed,
    }
  }

  const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  it('fetches with drafts, then again after a change, until stopped', async () => {
    const fake = fakeClient()
    fake.results.push(['first'], ['second'])
    const seen: unknown[] = []
    const stop = liveQuery(
      fake.client,
      'q',
      {type: 'x'},
      {
        tag: 't',
        delayMs: 5,
        onResult: (result) => seen.push(result),
        onError: (error) => assert.fail(String(error)),
      },
    )
    await tick(1)
    assert.deepEqual(seen, [['first']])
    assert.deepEqual(fake.fetches[0], {
      query: 'q',
      params: {type: 'x'},
      options: {perspective: 'raw', tag: 't'},
    })
    fake.change()
    fake.change()
    await tick(20)
    assert.equal(fake.fetches.length, 2, 'two changes in a row fetch once')
    assert.deepEqual(seen, [['first'], ['second']])
    stop()
    assert.equal(fake.unsubscribed(), true)
    fake.change()
    await tick(20)
    assert.equal(fake.fetches.length, 2)
  })
})

describe('ContentList', () => {
  const [, makerProjects] = MAKER_LISTS
  const makerPosts = MAKER_LISTS[0]!

  function render(node: ReactNode) {
    return renderToStaticMarkup(createElement(ThemeProvider, {theme: studioTheme('staging')}, node))
  }

  function view(state: Parameters<typeof ContentListView>[0]['state'], rows = [] as never[]) {
    return render(
      createElement(ContentListView, {
        spec: makerPosts,
        state,
        rows,
        onRetry: noop,
        renderRow: (row) => createElement('a', {'data-row': row.id}, row.id),
        createButton: createElement('button', null, createLabel(makerPosts)),
      }),
    )
  }

  it('says when it is loading', () => {
    assert.match(view({status: 'loading'}), /data-list-state="loading"/)
  })

  it('says when it failed, with a way to try again', () => {
    const html = view({status: 'error', error: new Error('Network down')})
    assert.match(html, /data-list-state="error"/)
    assert.match(html, /Couldn(&#x27;|')t load the blog posts/)
    assert.match(html, /Network down/)
    assert.match(html, /Try again/)
  })

  it("shows the audience's empty state and its create button", () => {
    const html = view({
      status: 'ready',
      documents: [
        {_id: 'a', _type: 'blogPost', audience: 'DEV'},
        {_id: 'b', _type: 'blogPost', audience: 'DEV'},
      ],
    })
    assert.match(html, /No Maker blog posts yet/)
    assert.match(html, /All 2 blog posts are Developer\. A post you create here starts as Maker\./)
    assert.match(html, /New Maker blog post/)
    assert.equal(emptyMessage(makerProjects!), 'No Maker projects yet')
  })

  it('draws a row per document', () => {
    const rows = mergeDrafts([
      {_id: 'a', _type: 'blogPost'},
      {_id: 'b', _type: 'blogPost'},
    ])
    const html = view({status: 'ready', documents: []}, rows as never[])
    assert.match(html, /data-list-state="ready"/)
    assert.equal(html.match(/data-row=/g)?.length, 2)
  })

  it('shows the sort order in a wide pane and only the icon in a narrow one', () => {
    const sortButton = (compact: boolean) =>
      render(
        createElement(SortButton, {spec: makerProjects!, sort: 'titleAsc', onSort: noop, compact}),
      )
    assert.match(sortButton(false), />Title, A to Z</)
    assert.doesNotMatch(sortButton(true), />Title, A to Z</)
    assert.match(sortButton(true), /aria-label="Sort projects: Title, A to Z"/)
  })

  it('goes compact only below the header width', () => {
    assert.equal(isCompactHeader(COMPACT_HEADER_WIDTH - 1), true)
    assert.equal(isCompactHeader(COMPACT_HEADER_WIDTH), false)
    assert.equal(isCompactHeader(1200), false)
    // A collapsed or not yet measured pane reports 0; keep the full button for when it opens.
    assert.equal(isCompactHeader(0), false)
  })

  describe('header slot', () => {
    /** Just enough of the DOM for `headerActions`: tags, children and the queries it makes. */
    interface FakeElement {
      tag: string
      attrs: Record<string, string>
      children: FakeElement[]
      parentElement: FakeElement | null
      contains: (other: FakeElement) => boolean
      querySelector: (selector: string) => FakeElement | null
      querySelectorAll: (selector: string) => FakeElement[]
    }

    function el(
      tag: string,
      attrs: Record<string, string>,
      ...children: FakeElement[]
    ): FakeElement {
      const descendants = (node: FakeElement): FakeElement[] =>
        node.children.flatMap((child) => [child, ...descendants(child)])
      const matches = (node: FakeElement, selector: string) =>
        selector.split(',').some((part) => {
          const one = part.trim()
          const attr = /^\[([\w-]+)="([^"]+)"\]$/.exec(one)
          return attr ? node.attrs[attr[1]!] === attr[2] : node.tag === one
        })
      const node: FakeElement = {
        tag,
        attrs,
        children,
        parentElement: null,
        contains: (other) => other === node || descendants(node).includes(other),
        querySelector: (selector) => descendants(node).find((d) => matches(d, selector)) ?? null,
        querySelectorAll: (selector) => descendants(node).filter((d) => matches(d, selector)),
      }
      for (const child of children) child.parentElement = node
      return node
    }

    function pane(withBackButton: boolean) {
      const add = el('button', {id: 'add'})
      const actions = el('div', {id: 'actions'}, add)
      const title = el('div', {'data-ui': 'Text'})
      const row = el(
        'div',
        {id: 'row'},
        ...(withBackButton ? [el('div', {}, el('button', {id: 'back'}))] : []),
        el('div', {id: 'title-box'}, title),
        actions,
      )
      return {pane: el('div', {}, el('div', {'data-testid': 'pane-header'}, row)), actions}
    }

    it('finds the box of buttons next to the title', () => {
      const {pane: root, actions} = pane(false)
      assert.equal(headerActions(root as unknown as Element), actions)
    })

    it('skips the back button that phones show before the title', () => {
      const {pane: root, actions} = pane(true)
      assert.equal(headerActions(root as unknown as Element), actions)
    })

    it('gives up when the header has no buttons', () => {
      const root = el(
        'div',
        {},
        el('div', {'data-testid': 'pane-header'}, el('div', {'data-ui': 'Text'})),
      )
      assert.equal(headerActions(root as unknown as Element), null)
    })
  })

  describe('second line of an empty list', () => {
    const developerProjects = DEVELOPER_LISTS[1]!
    const doc = (id: string, audience?: string) => ({_id: id, _type: 'project', audience})

    it('counts the documents of the other audience, a draft and its published copy once', () => {
      assert.equal(
        emptyDetail(makerPosts, [
          {_id: 'a', _type: 'blogPost', audience: 'DEV'},
          {_id: 'drafts.a', _type: 'blogPost', audience: 'DEV'},
          {_id: 'b', _type: 'blogPost', audience: 'DEV'},
        ]),
        'All 2 blog posts are Developer. A post you create here starts as Maker.',
      )
    })

    it('says "the one" for a single document', () => {
      assert.equal(
        emptyDetail(developerProjects, [doc('a', 'MAK')]),
        'The one project is Maker. A project you create here starts as Developer.',
      )
    })

    it('only says where a new one goes when there are no other documents', () => {
      assert.equal(
        emptyDetail(developerProjects, []),
        'A project you create here starts as Developer.',
      )
      assert.equal(
        emptyDetail(developerProjects, [doc('a')]),
        'A project you create here starts as Developer.',
      )
    })

    it('has no second line for lists without an audience', () => {
      assert.equal(emptyDetail(PEOPLE_LIST, []), null)
    })
  })
})
