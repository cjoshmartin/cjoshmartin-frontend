/**
 * What the Studio's top bar shows (REP-240, phase 3), as plain data so tests can check it without
 * a browser. The components in components/navbar/ draw it.
 */
import type {PixelIconName} from '../../components/design-system/icons/registry.ts'
import {CREATE_MENU} from '../structure/templates.ts'

/**
 * Sanity's own breakpoints (Sanity UI's `media`), so the bar changes at the same widths as the
 * panes under it.
 */
export const NAVBAR_BREAKPOINTS = {tablet: 600, small: 900, laptop: 1200, large: 1800} as const

export type NavbarSize = 'phone' | 'tablet' | 'small' | 'laptop' | 'large'

export function navbarSize(width: number): NavbarSize {
  if (width >= NAVBAR_BREAKPOINTS.large) return 'large'
  if (width >= NAVBAR_BREAKPOINTS.laptop) return 'laptop'
  if (width >= NAVBAR_BREAKPOINTS.small) return 'small'
  if (width >= NAVBAR_BREAKPOINTS.tablet) return 'tablet'
  return 'phone'
}

export interface NavbarLayout {
  /** A menu button that opens the drawer with the tools, workspaces and account entries. */
  menuButton: boolean
  /** "cjoshmartin.com" and the workspace's subtitle next to its icon. */
  workspaceName: boolean
  /** "+ Create" with its label, instead of only `+`. */
  createLabel: boolean
  /** How the create menu opens. */
  createMenu: 'menu' | 'dialog' | 'fullscreen'
  /** Structure, Presentation, Vision… in the bar. Otherwise they are in the drawer. */
  toolsInBar: boolean
  /** A search box with its shortcut, instead of only the search icon. */
  searchBox: boolean
  /** Search opens full screen instead of in a panel under the box. */
  searchFullscreen: boolean
  /** Sanity's perspective menu (Drafts, Published, releases) in the bar. Otherwise in the drawer. */
  perspectiveInBar: boolean
  /** The account menu under the avatar. Otherwise its entries are in the drawer. */
  accountMenu: boolean
  /** The staging bar's full text, or the short one. */
  stagingBarFull: boolean
}

/** The plan's table "Screen sizes", row "Top bar" and the rows under it. */
export function navbarLayout(size: NavbarSize): NavbarLayout {
  const wide = size === 'laptop' || size === 'large'
  const fromSmall = size !== 'phone' && size !== 'tablet'
  return {
    menuButton: !wide,
    workspaceName: size !== 'phone',
    createLabel: fromSmall,
    createMenu: size === 'phone' ? 'fullscreen' : size === 'tablet' ? 'dialog' : 'menu',
    toolsInBar: wide,
    searchBox: fromSmall,
    searchFullscreen: !fromSmall,
    perspectiveInBar: fromSmall,
    accountMenu: wide,
    stagingBarFull: fromSmall,
  }
}

/** The search box's shortcut: `⌘K` on a Mac, `Ctrl K` elsewhere. */
export function searchShortcut(platform: string): string {
  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘K' : 'Ctrl K'
}

export interface CreateEntry {
  templateId: string
  schemaType: string
  title: string
  icon: PixelIconName
  /** A short label on the right, such as "Tag". */
  label?: string
}

/** Icons of the create menu, the same as the sidebar's. */
const CREATE_ICONS: Record<string, PixelIconName> = {
  blogPost: 'rss',
  project: 'device-laptop',
  service: 'server',
  flexPage: 'file',
  person: 'users',
  testimonial: 'quote',
  medium: 'tag',
  technology: 'tag',
  redirect: 'arrow-right',
}

const TAG_TYPES = new Set(['medium', 'technology'])

export const CREATE_FOOTNOTE = 'Home and Site settings are single documents, so they are not here.'

/**
 * The entries of "+ Create", in the order REP-240 decided, from the workspace's templates. A
 * template the workspace doesn't have is left out.
 */
export function createEntries(
  templates: ReadonlyArray<{id: string; title: string; schemaType: string}>,
): CreateEntry[] {
  return CREATE_MENU.flatMap((templateId) => {
    const template = templates.find((candidate) => candidate.id === templateId)
    if (!template) return []
    return [
      {
        templateId,
        schemaType: template.schemaType,
        title: template.title,
        icon: CREATE_ICONS[template.schemaType] ?? 'file',
        ...(TAG_TYPES.has(template.schemaType) ? {label: 'Tag'} : {}),
      },
    ]
  })
}

/**
 * The entries that match what was typed in the menu's filter: every word must appear in the title
 * or the label, in any order and case. "maker" keeps the three Maker entries.
 */
export function filterCreateEntries(entries: CreateEntry[], query: string): CreateEntry[] {
  const words = query.toLowerCase().split(/[\s·-]+/).filter(Boolean)
  if (words.length === 0) return entries
  return entries.filter((entry) => {
    const text = `${entry.title} ${entry.label ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/**
 * The same page in production: a staging path with its first segment swapped, so "Open in
 * production" keeps the open list or document. Anything that isn't a staging path opens
 * production's front page.
 */
export function productionPath(pathname: string, search = '', hash = ''): string {
  const match = /^\/staging(?=\/|$)(.*)$/.exec(pathname)
  if (!match) return '/production'
  return `/production${match[1]}${search}${hash}`
}

export const STAGING_BAR_TEXT = {
  title: 'Staging: the test copy.',
  detail: 'Agents write here. Nothing here reaches the live site.',
  link: 'Open in production',
  shortLink: 'Production',
} as const

export const WORKSPACE_NOTE = 'Both are cjoshmartin.com. Staging uses white as its accent.'

/** Sanity's management site for this project: the account menu's links go there. */
export const SANITY_MANAGE_URL = 'https://www.sanity.io/manage/project'

export function manageProjectUrl(projectId: string): string {
  return `${SANITY_MANAGE_URL}/${projectId}`
}

export function inviteMembersUrl(projectId: string): string {
  return `${SANITY_MANAGE_URL}/${projectId}/members?invite=true`
}

/** Where "Help and resources" goes: Sanity's help and support page, as in Sanity's own menu. */
export const HELP_URL = 'https://www.sanity.io/contact/support'
