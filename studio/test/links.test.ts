/**
 * The Links page (REP-280, phase 7): the first list of links, where each link opens, the checks
 * before saving, the edits, saving over another tab's change, the migration that writes the first
 * list, the wiring into both workspaces and /admin, and the page in each state and mode.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {JSDOM} from 'jsdom'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

import {adminRedirect} from '../../lib/adminRedirect.ts'
import {linksCss} from '../components/links/css.ts'
import {LinksPage, type LinksPageProps} from '../components/links/LinksPage.tsx'
import type {LinksState} from '../components/links/useLinksDocument.ts'
import {
  canEditLinks,
  displayUrl,
  INITIAL_LINK_GROUPS,
  initialLinksDocument,
  type LinkGroup,
  linkEdits,
  linkHref,
  type LinksClient,
  LINKS_DOCUMENT_ID,
  LINKS_TEXT,
  LINKS_TOOL_NAME,
  LINKS_TYPE,
  linkTarget,
  saveGroups,
  type SaveOutcome,
  STUDIO_ORIGIN,
  validateGroupTitle,
  validateLink,
} from '../lib/links.ts'
import migration from '../migrations/2026-12-18-studio-links/index.ts'
import config from '../sanity.config'
import {schemaTypes} from '../schemaTypes/index.ts'
import {CREATE_MENU, templates} from '../structure/templates.ts'

const allLinks = (groups: LinkGroup[]) => groups.flatMap((group) => group.links)

describe('the first list of links', () => {
  it('has the four groups of the plan, in order', () => {
    assert.deepEqual(
      INITIAL_LINK_GROUPS.map((group) => [group.title, group.links.map((link) => link.title)]),
      [
        ['Site', ['Home', 'Projects', 'Blog', 'Resume', 'Start a project', 'Design system', 'Screen', 'Sitemap']],
        ['Studio', ['Production workspace', 'Staging workspace', 'Sanity project settings']],
        ['Code and work', ['GitHub repo', 'Pull requests', 'Actions', 'Vercel', 'Linear']],
        ['Analytics and search', ['Plausible', 'PostHog', 'Google Analytics', 'Google Search Console']],
      ],
    )
  })

  it('only has absolute https addresses, each once, that pass the page’s own checks', () => {
    const links = allLinks(INITIAL_LINK_GROUPS)
    for (const link of links) {
      assert.equal(new URL(link.url).protocol, 'https:', link.title)
      assert.deepEqual(validateLink(link, INITIAL_LINK_GROUPS, link._key), {}, link.title)
    }
    assert.equal(new Set(links.map((link) => link.url)).size, links.length)
    assert.equal(new Set(links.map((link) => link._key)).size, links.length)
  })

  it('has no tokens, keys or share links: the list is public in the repo and the bundle', () => {
    for (const link of allLinks(INITIAL_LINK_GROUPS)) {
      assert.doesNotMatch(link.url, /[?&](token|key|auth|secret|share)/i, link.title)
    }
  })

  it('uses the addresses of REP-280 and the mockup', () => {
    const url = (title: string) => allLinks(INITIAL_LINK_GROUPS).find((link) => link.title === title)?.url
    assert.equal(url('Production workspace'), 'https://cjoshmartin.sanity.studio/production')
    assert.equal(url('Staging workspace'), 'https://cjoshmartin.sanity.studio/staging')
    assert.equal(url('Sanity project settings'), 'https://www.sanity.io/manage/project/j3vdh6ti')
    assert.equal(url('GitHub repo'), 'https://github.com/cjoshmartin/cjoshmartin-frontend')
    assert.equal(url('Linear'), 'https://linear.app/reprogrammed-software/project/cjoshmartincom-e0aa5d8b83a4')
    assert.equal(url('Vercel'), 'https://vercel.com/josh-martins-projects-0186b4e9/cjoshmartin-frontend')
    assert.equal(url('Plausible'), 'https://plausible.technicalchicago.com/cjoshmartin.com')
    assert.equal(url('Sitemap'), 'https://cjoshmartin.com/sitemap.xml')
  })

  it('opens the two workspaces in the same tab, and every other site in a new one', () => {
    for (const link of allLinks(INITIAL_LINK_GROUPS)) {
      const intoStudio = link.url.startsWith(STUDIO_ORIGIN)
      assert.equal(link.newTab, !intoStudio, link.title)
    }
  })

  it('is a fresh copy each time, so editing one never changes the list', () => {
    const document = initialLinksDocument()
    document.groups[0]!.links[0]!.title = 'Changed'
    assert.equal(INITIAL_LINK_GROUPS[0]!.links[0]!.title, 'Home')
    assert.deepEqual(
      {_id: document._id, _type: document._type},
      {_id: 'private.studioLinks', _type: 'studioLinks'},
    )
  })
})

describe('where a link opens', () => {
  it('opens another site in a new tab, with rel="noopener noreferrer"', () => {
    assert.deepEqual(linkTarget({newTab: true}), {target: '_blank', rel: 'noopener noreferrer'})
    assert.deepEqual(linkTarget({newTab: false}), {})
  })

  it('keeps a link into the hosted Studio inside the Studio you’re in', () => {
    const staging = `${STUDIO_ORIGIN}/staging`
    assert.equal(linkHref(staging, 'http://localhost:3334'), '/staging')
    assert.equal(linkHref(`${STUDIO_ORIGIN}/production/links?x=1#y`, 'http://localhost:3334'), '/production/links?x=1#y')
    assert.equal(linkHref(staging, STUDIO_ORIGIN), staging)
    assert.equal(linkHref('https://cjoshmartin.com/blog', 'http://localhost:3334'), 'https://cjoshmartin.com/blog')
  })

  it('shows the address without https://, www. or a final slash', () => {
    assert.equal(displayUrl('https://www.sanity.io/manage/project/j3vdh6ti'), 'sanity.io/manage/project/j3vdh6ti')
    assert.equal(displayUrl('https://cjoshmartin.com/'), 'cjoshmartin.com')
  })
})

describe('the checks before saving', () => {
  const groups = initialLinksDocument().groups

  it('needs a title and an address', () => {
    assert.deepEqual(validateLink({title: ' ', url: '', newTab: true}, groups), {
      title: 'Give the link a title.',
      url: 'Enter the address.',
    })
  })

  it('needs a full https address', () => {
    for (const url of ['hello', 'example.com', 'http://example.com', 'https://', 'ftp://example.com', '/blog']) {
      assert.ok(validateLink({title: 'A', url, newTab: true}, groups).url, url)
    }
    assert.deepEqual(validateLink({title: 'A', url: 'https://example.com', newTab: true}, groups), {})
  })

  it('refuses an address another link already has, naming that link', () => {
    assert.equal(
      validateLink({title: 'Again', url: 'https://cjoshmartin.com/blog/', newTab: true}, groups).url,
      '“Blog” in Site already has this address.',
    )
    // The link being edited may keep its own address.
    assert.deepEqual(validateLink({title: 'Blog', url: 'https://cjoshmartin.com/blog', newTab: true}, groups, 'blog'), {})
  })

  it('needs a group title', () => {
    assert.equal(validateGroupTitle('  '), 'Give the group a title.')
    assert.equal(validateGroupTitle('Tools'), undefined)
  })
})

describe('the edits', () => {
  const groups = initialLinksDocument().groups
  const site = (next: LinkGroup[]) => next.find((group) => group._key === 'site')!
  const input = {title: ' REP-280 test ', url: ' https://example.com ', newTab: true}

  it('adds a link at the end of its group, trimmed', () => {
    const next = linkEdits.addLink(groups, 'site', input, 'new')
    assert.deepEqual(site(next).links.at(-1), {
      _key: 'new',
      _type: 'studioLink',
      title: 'REP-280 test',
      url: 'https://example.com',
      newTab: true,
    })
    assert.equal(site(groups).links.length, 8, 'the input is left alone')
  })

  it('edits a link in place, and brings back one deleted elsewhere meanwhile', () => {
    const edited = linkEdits.updateLink(groups, 'site', 'blog', {title: 'Writing', url: 'https://cjoshmartin.com/blog', newTab: false})
    assert.deepEqual(site(edited).links[2], {
      _key: 'blog',
      _type: 'studioLink',
      title: 'Writing',
      url: 'https://cjoshmartin.com/blog',
      newTab: false,
    })
    const gone = linkEdits.deleteLink(groups, 'site', 'blog')
    const back = linkEdits.updateLink(gone, 'site', 'blog', input)
    assert.equal(site(back).links.at(-1)!._key, 'blog')
  })

  it('deletes and moves links', () => {
    assert.ok(!site(linkEdits.deleteLink(groups, 'site', 'home')).links.some((link) => link._key === 'home'))
    const moved = linkEdits.moveLink(groups, 'site', 'sitemap', 'home')
    assert.deepEqual(site(moved).links.slice(0, 2).map((link) => link._key), ['sitemap', 'home'])
    // A link that's gone leaves the order as it was.
    assert.deepEqual(site(linkEdits.moveLink(groups, 'site', 'nothing', 'home')).links, site(groups).links)
  })

  it('adds, renames, moves and deletes groups', () => {
    const added = linkEdits.addGroup(groups, ' Tools ', 'tools')
    assert.deepEqual(added.at(-1), {_key: 'tools', _type: 'linkGroup', title: 'Tools', links: []})
    assert.equal(linkEdits.renameGroup(added, 'tools', 'Other').at(-1)!.title, 'Other')
    assert.deepEqual(
      linkEdits.moveGroup(added, 'tools', 'site').map((group) => group._key),
      ['tools', 'site', 'studio', 'code-and-work', 'analytics-and-search'],
    )
    assert.deepEqual(
      linkEdits.deleteGroup(added, 'studio').map((group) => group._key),
      ['site', 'code-and-work', 'analytics-and-search', 'tools'],
    )
  })
})

/** A client that records calls, and answers or fails as told. */
function fakeClient(answer: () => Promise<{_rev?: string}>) {
  const calls: string[] = []
  const client: LinksClient = {
    create: (document) => {
      calls.push(`create ${document._id}`)
      return answer()
    },
    patch: (id) => ({
      ifRevisionId: (rev) => ({
        set: ({groups}) => ({
          commit: () => {
            calls.push(`patch ${id} if ${rev} with ${groups.length} groups`)
            return answer()
          },
        }),
      }),
    }),
  }
  return {client, calls}
}

const failing = (statusCode: number) => () => Promise.reject(Object.assign(new Error('no'), {statusCode}))

describe('saving', () => {
  const groups = initialLinksDocument().groups

  it('patches only the version the page showed, and returns the new revision', async () => {
    const {client, calls} = fakeClient(() => Promise.resolve({_rev: 'r2'}))
    assert.deepEqual(await saveGroups(client, 'r1', groups), {result: 'saved', rev: 'r2'})
    assert.deepEqual(calls, ['patch private.studioLinks if r1 with 4 groups'])
  })

  it('creates the document when the dataset has none', async () => {
    const {client, calls} = fakeClient(() => Promise.resolve({_rev: 'r1'}))
    assert.deepEqual(await saveGroups(client, undefined, groups), {result: 'saved', rev: 'r1'})
    assert.deepEqual(calls, ['create private.studioLinks'])
  })

  it('reports a change made in another tab, instead of overwriting it', async () => {
    assert.deepEqual(await saveGroups(fakeClient(failing(409)).client, 'old', groups), {result: 'conflict'})
    assert.deepEqual(await saveGroups(fakeClient(failing(409)).client, undefined, groups), {result: 'conflict'})
  })

  it('tells a refused save from a failed one', async () => {
    assert.deepEqual(await saveGroups(fakeClient(failing(403)).client, 'r1', groups), {result: 'forbidden'})
    assert.deepEqual(await saveGroups(fakeClient(failing(500)).client, 'r1', groups), {result: 'error'})
    assert.deepEqual(await saveGroups(fakeClient(() => Promise.reject(new Error('offline'))).client, 'r1', groups), {
      result: 'error',
    })
  })

  it('lets every role but viewer edit', () => {
    assert.equal(canEditLinks([{name: 'administrator'}]), true)
    assert.equal(canEditLinks([{name: 'editor'}]), true)
    assert.equal(canEditLinks([{name: 'viewer'}]), false)
    assert.equal(canEditLinks(undefined), false)
  })
})

async function runMigration(existing: Array<{_id: string; _type: string}>) {
  const documents = async function* () {
    for (const document of existing) yield document
  }
  const migrate = migration.migrate as unknown as (
    documents: () => AsyncIterable<unknown>,
    context: unknown,
  ) => AsyncIterable<unknown>
  const mutations: unknown[] = []
  for await (const mutation of migrate(documents, {})) mutations.push(mutation)
  return mutations
}

describe('the migration 2026-12-18-studio-links', () => {
  it('reads only Links documents', () => {
    assert.deepEqual(migration.documentTypes, ['studioLinks'])
  })

  it('creates the Links document with the first list, only if it doesn’t exist', async () => {
    const mutations = await runMigration([])
    assert.deepEqual(mutations, [{type: 'createIfNotExists', document: initialLinksDocument()}])
  })

  it('leaves an existing Links document alone, so a second run changes nothing', async () => {
    assert.deepEqual(await runMigration([{_id: LINKS_DOCUMENT_ID, _type: LINKS_TYPE}]), [])
  })
})

describe('the wiring', () => {
  const workspaces = config as unknown as Array<{
    name: string
    tools?: (prev: Array<{name: string}>, context: unknown) => Array<{name: string; title: string}>
  }>

  it('adds Links after the other tools in both workspaces', () => {
    assert.deepEqual(
      workspaces.map((workspace) => workspace.name),
      ['production', 'staging'],
    )
    for (const workspace of workspaces) {
      const tools = workspace.tools!([{name: 'structure'}, {name: 'presentation'}, {name: 'vision'}], {})
      assert.deepEqual(
        tools.map((tool) => tool.name),
        ['structure', 'presentation', 'vision', 'links'],
        workspace.name,
      )
      assert.equal(tools.at(-1)!.title, 'Links')
    }
  })

  it('sends cjoshmartin.com/admin to this tool in production', () => {
    assert.equal(
      adminRedirect('https://cjoshmartin.sanity.studio').destination,
      `https://cjoshmartin.sanity.studio/production/${LINKS_TOOL_NAME}`,
    )
  })

  it('keeps the Links document out of search and "+ Create"', () => {
    const type = schemaTypes.find((candidate) => candidate.name === LINKS_TYPE) as
      | {__experimental_omnisearch_visibility?: boolean}
      | undefined
    assert.ok(type, 'the studioLinks type exists')
    assert.equal(type.__experimental_omnisearch_visibility, false)
    const resolve = templates as unknown as (prev: Array<{id: string; schemaType: string}>) => Array<{id: string}>
    const kept = resolve([
      {id: 'studioLinks', schemaType: 'studioLinks'},
      {id: 'person', schemaType: 'person'},
    ]).map((template) => template.id)
    assert.ok(!kept.includes('studioLinks'))
    assert.ok(kept.includes('person'))
    assert.ok(!CREATE_MENU.includes('studioLinks'))
  })
})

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

const html = (props: Partial<LinksPageProps>) => renderToStaticMarkup(page(props))

function anchor(markup: string, title: string): string {
  const found = new JSDOM(markup).window.document
  const link = [...found.querySelectorAll('a')].find((candidate) =>
    candidate.querySelector('.studio-links__link-title')?.textContent === title,
  )
  assert.ok(link, `no link ${title}`)
  return link.outerHTML
}

describe('the page in view mode', () => {
  it('shows the title, the sentence, and each group with its links and addresses', () => {
    const markup = html({})
    assert.match(markup, /<h1 class="studio-links__title">Links<\/h1>/)
    assert.ok(markup.includes(LINKS_TEXT.intro))
    assert.ok(markup.includes('>Edit links<'))
    for (const group of INITIAL_LINK_GROUPS) {
      assert.ok(markup.includes(`>${group.title}</h2>`), group.title)
      for (const link of group.links) {
        assert.ok(markup.includes(`>${link.title}</span>`), link.title)
        assert.ok(markup.includes(`>${displayUrl(link.url)}</span>`), link.url)
      }
    }
  })

  it('opens other sites in a new tab with noopener noreferrer, and the Studio in the same tab', () => {
    const markup = html({})
    const github = anchor(markup, 'GitHub repo')
    assert.match(github, /target="_blank"/)
    assert.match(github, /rel="noopener noreferrer"/)
    assert.match(github, /opens in a new tab/)
    const staging = anchor(markup, 'Staging workspace')
    assert.match(staging, /href="\/staging"/)
    assert.doesNotMatch(staging, /target=|rel=/)
  })

  it('has no Edit button for someone who can’t edit, and says why', () => {
    const markup = html({canEdit: false})
    assert.ok(!markup.includes(LINKS_TEXT.edit))
    assert.ok(markup.includes(LINKS_TEXT.readOnly))
  })

  it('shows loading, error and empty states', () => {
    assert.match(html({state: {status: 'loading'}}), /data-links-state="loading"/)
    const error = html({state: {status: 'error', error: new Error('Network down')}})
    assert.match(error, /data-links-state="error"/)
    assert.ok(error.includes('Network down'))
    assert.ok(error.includes('Try again'))
    const empty = html({state: {status: 'ready', document: null}})
    assert.match(empty, /data-links-state="empty"/)
    assert.ok(empty.includes(LINKS_TEXT.empty))
  })
})

describe('the page in edit mode', () => {
  it('has Done, the editing sentence, handles, Rename, Edit, ×, + Add link and + Add group', () => {
    const markup = html({initialEditing: true})
    assert.ok(markup.includes('>Done<'))
    assert.ok(markup.includes(LINKS_TEXT.editing))
    assert.ok(markup.includes('aria-label="Move the group Site"'))
    assert.ok(markup.includes('aria-label="Move the link Home"'))
    assert.ok(markup.includes('aria-label="Rename the group Site"'))
    assert.ok(markup.includes('aria-label="Edit the link Home"'))
    assert.ok(markup.includes('aria-label="Delete the link Home"'))
    assert.ok(markup.includes('aria-label="Delete the group Site"'))
    assert.ok(markup.includes(LINKS_TEXT.addLink))
    assert.ok(markup.includes(LINKS_TEXT.addGroup))
    assert.ok(!markup.includes('target="_blank"'), 'no links to follow while editing')
  })

  it('can’t be opened without the right to edit', () => {
    assert.ok(!html({initialEditing: true, canEdit: false}).includes(LINKS_TEXT.editing))
  })
})

describe('the page’s CSS', () => {
  const css = linksCss()

  it('has one column under 900px and two from there, up to 1200px wide', () => {
    assert.match(css, /\.studio-links__grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/)
    assert.match(css, /@media \(min-width: 900px\) \{\s*\.studio-links__grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/)
    assert.match(css, /\.studio-links__inner \{ max-width: 1200px;/)
  })

  it('makes every control 44px on phones, and the handles drag without scrolling the page', () => {
    const phone = css.slice(css.indexOf('@media (max-width: 599px)'))
    for (const selector of ['.studio-links__button', '.studio-links__icon-button', '.studio-links__handle']) {
      assert.ok(phone.includes(selector), selector)
    }
    assert.match(phone, /min-height: 44px/)
    assert.match(css, /\.studio-links__handle \{[^}]*touch-action: none;/)
  })
})
