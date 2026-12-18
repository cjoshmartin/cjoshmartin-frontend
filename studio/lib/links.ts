/**
 * The Links page (REP-280, phase 7 of docs/studio-redesign-plan.md): every link for running the
 * site, in one document per dataset that you edit on the page. Plain data and pure functions, so
 * tests can check them without a browser; components/links/ draws them.
 */
import {PROJECT_ID} from './constants.ts'

/** The Links tool's name: its address is /<workspace>/links, and cjoshmartin.com/admin opens it. */
export const LINKS_TOOL_NAME = 'links'

export const LINKS_TYPE = 'studioLinks'

/**
 * The one Links document of a dataset. Both datasets are public, but a document whose ID has a dot
 * can only be read when logged in, so the links never show to someone who isn't.
 */
export const LINKS_DOCUMENT_ID = 'private.studioLinks'

/** The hosted Studio. A link to it opens in the Studio you're in, whichever host that is. */
export const STUDIO_ORIGIN = 'https://cjoshmartin.sanity.studio'

export interface StudioLink {
  _key: string
  _type: 'studioLink'
  title: string
  url: string
  /** Opens in a new tab with rel="noopener noreferrer". Links into the Studio don't. */
  newTab: boolean
}

export interface LinkGroup {
  _key: string
  _type: 'linkGroup'
  title: string
  links: StudioLink[]
}

export interface LinksDocument {
  _id: string
  _type: typeof LINKS_TYPE
  _rev?: string
  groups: LinkGroup[]
}

export const LINKS_TEXT = {
  title: 'Links',
  intro:
    'Everything for running the site. cjoshmartin.com/admin opens this page. External links open in a new tab.',
  edit: 'Edit links',
  done: 'Done',
  editing: 'Editing. Reordering, renaming and deleting save right away. Drag :: to reorder.',
  readOnly: 'You can see these links, but your role in this project can’t change them.',
  addLink: '+ Add link',
  addGroup: '+ Add group',
  newGroupTitle: 'New group',
  empty: 'There are no links yet.',
  emptyGroup: 'No links in this group yet.',
  loadError: 'Couldn’t load the links.',
  conflict:
    'The links changed in another tab or by someone else. This page now shows that version, and nothing of yours was saved.',
  saveError: 'Saving failed. Nothing was changed.',
  forbidden: 'Saving failed: your role in this project can’t change the links.',
} as const

const link = (key: string, title: string, url: string, newTab = true): StudioLink => ({
  _key: key,
  _type: 'studioLink',
  title,
  url,
  newTab,
})

const SITE = 'https://cjoshmartin.com'
const REPO = 'https://github.com/cjoshmartin/cjoshmartin-frontend'

/**
 * The first list (the plan's phase 7 table): the mockup's links, plus Start a project, Design
 * system and Screen. The migration 2026-12-18-studio-links writes it once into each dataset; after
 * that, the page edits the document and this list isn't read again.
 *
 * Everything here ends up in the repo and in the Studio bundle, which are public: no tokens, no
 * private share links.
 */
export const INITIAL_LINK_GROUPS: LinkGroup[] = [
  {
    _key: 'site',
    _type: 'linkGroup',
    title: 'Site',
    links: [
      link('home', 'Home', `${SITE}/`),
      link('projects', 'Projects', `${SITE}/projects`),
      link('blog', 'Blog', `${SITE}/blog`),
      link('resume', 'Resume', `${SITE}/resume`),
      link('start-a-project', 'Start a project', `${SITE}/start-a-project`),
      link('design-system', 'Design system', `${SITE}/design-system`),
      link('screen', 'Screen', `${SITE}/screen`),
      link('sitemap', 'Sitemap', `${SITE}/sitemap.xml`),
    ],
  },
  {
    _key: 'studio',
    _type: 'linkGroup',
    title: 'Studio',
    links: [
      link('production', 'Production workspace', `${STUDIO_ORIGIN}/production`, false),
      link('staging', 'Staging workspace', `${STUDIO_ORIGIN}/staging`, false),
      link('sanity-project', 'Sanity project settings', `https://www.sanity.io/manage/project/${PROJECT_ID}`),
    ],
  },
  {
    _key: 'code-and-work',
    _type: 'linkGroup',
    title: 'Code and work',
    links: [
      link('github', 'GitHub repo', REPO),
      link('pull-requests', 'Pull requests', `${REPO}/pulls`),
      link('actions', 'Actions', `${REPO}/actions`),
      link('vercel', 'Vercel', 'https://vercel.com/josh-martins-projects-0186b4e9/cjoshmartin-frontend'),
      link('linear', 'Linear', 'https://linear.app/reprogrammed-software/project/cjoshmartincom-e0aa5d8b83a4'),
    ],
  },
  {
    _key: 'analytics-and-search',
    _type: 'linkGroup',
    title: 'Analytics and search',
    links: [
      link('plausible', 'Plausible', 'https://plausible.technicalchicago.com/cjoshmartin.com'),
      link('posthog', 'PostHog', 'https://us.posthog.com'),
      link('google-analytics', 'Google Analytics', 'https://analytics.google.com'),
      link('search-console', 'Google Search Console', 'https://search.google.com/search-console'),
    ],
  },
]

export function initialLinksDocument(): LinksDocument {
  return {_id: LINKS_DOCUMENT_ID, _type: LINKS_TYPE, groups: structuredClone(INITIAL_LINK_GROUPS)}
}

/**
 * Where a link goes from the Studio at `currentOrigin`. A link into the hosted Studio becomes a
 * path, so "Staging workspace" opens staging in the Studio you're in: the local one on localhost,
 * the hosted one inside the Sanity Dashboard.
 */
export function linkHref(url: string, currentOrigin?: string): string {
  const parsed = parseUrl(url)
  if (!parsed || parsed.origin !== STUDIO_ORIGIN) return url
  const path = `${parsed.pathname}${parsed.search}${parsed.hash}`
  return currentOrigin === STUDIO_ORIGIN ? url : path
}

/** A new tab gets rel="noopener noreferrer", so the other site can't reach back into the Studio. */
export function linkTarget(link: Pick<StudioLink, 'newTab'>): {target?: '_blank'; rel?: string} {
  return link.newTab ? {target: '_blank', rel: 'noopener noreferrer'} : {}
}

/** The address under a link: without `https://`, `www.` and a trailing slash. */
export function displayUrl(url: string): string {
  return url
    .replace(/^https:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

/** Two addresses that open the same page: the same apart from case in the host and a final `/`. */
function sameAddress(a: string, b: string): boolean {
  const normalize = (value: string) => {
    const parsed = parseUrl(value.trim())
    return parsed ? parsed.href.replace(/\/$/, '') : value.trim()
  }
  return normalize(a) === normalize(b)
}

export interface LinkInput {
  title: string
  url: string
  newTab: boolean
}

export interface LinkErrors {
  title?: string
  url?: string
}

/**
 * What's wrong with a link before it's saved: a title, an `https` address, and no other link in
 * the document with the same address. `ignoreKey` is the link being edited.
 */
export function validateLink(input: LinkInput, groups: LinkGroup[], ignoreKey?: string): LinkErrors {
  const errors: LinkErrors = {}
  if (!input.title.trim()) errors.title = 'Give the link a title.'
  const url = input.url.trim()
  const parsed = parseUrl(url)
  if (!url) errors.url = 'Enter the address.'
  else if (!parsed || !/^https:\/\/[^/]/.test(url)) {
    errors.url = 'Enter a full address that starts with https://, for example https://example.com.'
  } else if (parsed.protocol !== 'https:') {
    errors.url = 'The address must start with https://.'
  } else {
    const duplicate = groups
      .flatMap((group) => group.links.map((other) => ({group, other})))
      .find(({other}) => other._key !== ignoreKey && sameAddress(other.url, url))
    if (duplicate) {
      errors.url = `“${duplicate.other.title}” in ${duplicate.group.title} already has this address.`
    }
  }
  return errors
}

export function hasErrors(errors: LinkErrors): boolean {
  return Boolean(errors.title || errors.url)
}

/** A group title that's empty after trimming can't be saved. */
export function validateGroupTitle(title: string): string | undefined {
  return title.trim() ? undefined : 'Give the group a title.'
}

/** A random array key, as Sanity makes them. */
export function newKey(): string {
  return Math.random().toString(36).slice(2, 14).padEnd(12, '0')
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const next = items.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

function mapGroup(groups: LinkGroup[], groupKey: string, change: (group: LinkGroup) => LinkGroup) {
  return groups.map((group) => (group._key === groupKey ? change(group) : group))
}

/**
 * The edits of the page. Each takes the groups and returns new ones, leaving the input alone; an
 * edit that refers to a group or link that's gone returns the groups unchanged.
 */
export const linkEdits = {
  addGroup(groups: LinkGroup[], title: string, key = newKey()): LinkGroup[] {
    return [...groups, {_key: key, _type: 'linkGroup', title: title.trim(), links: []}]
  },
  renameGroup(groups: LinkGroup[], groupKey: string, title: string): LinkGroup[] {
    return mapGroup(groups, groupKey, (group) => ({...group, title: title.trim()}))
  },
  deleteGroup(groups: LinkGroup[], groupKey: string): LinkGroup[] {
    return groups.filter((group) => group._key !== groupKey)
  },
  moveGroup(groups: LinkGroup[], groupKey: string, overKey: string): LinkGroup[] {
    const from = groups.findIndex((group) => group._key === groupKey)
    const to = groups.findIndex((group) => group._key === overKey)
    return moveItem(groups, from, to)
  },
  addLink(groups: LinkGroup[], groupKey: string, input: LinkInput, key = newKey()): LinkGroup[] {
    const added: StudioLink = {_key: key, _type: 'studioLink', ...trimmed(input)}
    return mapGroup(groups, groupKey, (group) => ({...group, links: [...group.links, added]}))
  },
  /** A link that was deleted elsewhere while you edited it comes back at the end of its group. */
  updateLink(groups: LinkGroup[], groupKey: string, linkKey: string, input: LinkInput): LinkGroup[] {
    const group = groups.find((candidate) => candidate._key === groupKey)
    if (group && !group.links.some((item) => item._key === linkKey)) {
      return linkEdits.addLink(groups, groupKey, input, linkKey)
    }
    return mapGroup(groups, groupKey, (current) => ({
      ...current,
      links: current.links.map((item) => (item._key === linkKey ? {...item, ...trimmed(input)} : item)),
    }))
  },
  deleteLink(groups: LinkGroup[], groupKey: string, linkKey: string): LinkGroup[] {
    return mapGroup(groups, groupKey, (group) => ({
      ...group,
      links: group.links.filter((item) => item._key !== linkKey),
    }))
  },
  moveLink(groups: LinkGroup[], groupKey: string, linkKey: string, overKey: string): LinkGroup[] {
    return mapGroup(groups, groupKey, (group) => {
      const from = group.links.findIndex((item) => item._key === linkKey)
      const to = group.links.findIndex((item) => item._key === overKey)
      return {...group, links: moveItem(group.links, from, to)}
    })
  },
}

function trimmed(input: LinkInput): LinkInput {
  return {title: input.title.trim(), url: input.url.trim(), newTab: input.newTab}
}

/** The few client calls saving needs. Tests pass a fake. */
export interface LinksClient {
  create(document: LinksDocument): Promise<{_rev?: string}>
  patch(id: string): {
    ifRevisionId(rev: string): {
      set(attrs: {groups: LinkGroup[]}): {commit(): Promise<{_rev?: string}>}
    }
  }
}

export type SaveResult = 'saved' | 'conflict' | 'forbidden' | 'error'

export interface SaveOutcome {
  result: SaveResult
  /** The document's revision after a save, so the next one builds on it. */
  rev?: string
}

function statusCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const value = (error as {statusCode?: unknown}).statusCode
  return typeof value === 'number' ? value : undefined
}

/**
 * Saves new groups over the version the page showed (`rev`). If the document changed since,
 * Sanity refuses the patch (409) and nothing is overwritten: the page then shows the newer version.
 * Without a document yet (`rev` undefined), it creates one, unless one has appeared meanwhile.
 */
export async function saveGroups(
  client: LinksClient,
  rev: string | undefined,
  groups: LinkGroup[],
): Promise<SaveOutcome> {
  try {
    const saved =
      rev === undefined
        ? // Fails with 409 if a document appeared meanwhile, like a patch on an old version.
          await client.create({_id: LINKS_DOCUMENT_ID, _type: LINKS_TYPE, groups})
        : await client.patch(LINKS_DOCUMENT_ID).ifRevisionId(rev).set({groups}).commit()
    return {result: 'saved', rev: saved._rev}
  } catch (error) {
    const code = statusCode(error)
    if (code === 409) return {result: 'conflict'}
    if (code === 401 || code === 403) return {result: 'forbidden'}
    return {result: 'error'}
  }
}

/** The message for a save that didn't go through. */
export function saveMessage(result: Exclude<SaveResult, 'saved'>): string {
  if (result === 'conflict') return LINKS_TEXT.conflict
  if (result === 'forbidden') return LINKS_TEXT.forbidden
  return LINKS_TEXT.saveError
}

/** Only viewers can't edit. Every other role of this project can write documents. */
export function canEditLinks(roles: ReadonlyArray<{name: string}> | undefined): boolean {
  return Boolean(roles?.some((role) => role.name !== 'viewer'))
}
