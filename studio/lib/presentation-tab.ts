/**
 * The Presentation tab in the top bar follows the open document: with a blog post, project or other
 * page open in Structure, the tab opens Presentation on that page instead of the site's home page.
 * Sanity's own tab always reopens Presentation where it was last, which starts at the home page.
 *
 * The page is the first of the document's "Used on" links (presentation/resolve.ts), so the tab and
 * those links agree. Documents without a page (tags, for example) keep Sanity's own tab.
 *
 * Plain data and functions, so tests can check them without a browser. The navbar's ToolTabs uses
 * them through usePresentationTarget.
 */
import type {DocumentLocationsState} from 'sanity/presentation'

/** Sanity's id for a document pane opened by an intent link: `__edit__<document id>`. */
const EDIT_PANE_PREFIX = '__edit__'

interface RouterPane {
  id?: unknown
}

/**
 * The id of the document open in the tool that's showing (Structure): the last pane's id. A list
 * pane's id isn't a document's, so the caller still checks that a document has that id.
 */
export function openDocumentId(state: Record<string, unknown> | undefined): string | undefined {
  const tool = typeof state?.tool === 'string' ? state.tool : undefined
  const toolState = tool ? (state?.[tool] as {panes?: unknown} | undefined) : undefined
  const panes = Array.isArray(toolState?.panes) ? (toolState.panes as unknown[]) : []
  const group = panes.at(-1)
  const pane = (Array.isArray(group) ? group[0] : undefined) as RouterPane | undefined
  if (typeof pane?.id !== 'string' || pane.id === '') return undefined
  const id = pane.id.startsWith(EDIT_PANE_PREFIX) ? pane.id.slice(EDIT_PANE_PREFIX.length) : pane.id
  return id || undefined
}

/** The page a document is shown on: its first "Used on" link. */
export function firstLocationHref(state: DocumentLocationsState | null | undefined): string | undefined {
  return state?.locations?.find((location) => location.href)?.href
}

/** The intent that opens Presentation on the document's page, as its "Used on" links do. */
export function presentationIntentParams(
  document: {id: string; type: string},
  href: string,
  toolName: string,
): Record<string, string> {
  return {id: document.id, type: document.type, mode: 'presentation', presentation: toolName, preview: href}
}

/** A plain left click: modified clicks (new tab, new window) keep the link's own target. */
export function isPlainClick(event: {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/** Whether a link's path is the tool's: the tool's own path, or a page inside it. */
export function isToolPath(linkPath: string, toolPath: string): boolean {
  const link = linkPath.replace(/\/+$/, '')
  const tool = toolPath.replace(/\/+$/, '')
  return tool !== '' && (link === tool || link.startsWith(`${tool}/`))
}
