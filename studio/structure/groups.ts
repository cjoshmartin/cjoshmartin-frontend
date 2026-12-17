/**
 * The sidebar's groups (REP-240's decisions). Sanity draws a group title as a divider with text and
 * has no icon or style setting for it, so a small stylesheet adds the icon and the capitals.
 */
import {pixelPath} from '../../components/design-system/icons/pixelGrid.ts'
import {PIXEL_ICONS, type PixelIconName} from '../../components/design-system/icons/registry.ts'
import {DEVELOPER_LISTS, MAKER_LISTS} from '../lib/content-lists.ts'

export interface SidebarGroup {
  title: string
  icon: PixelIconName
  /** How many rows follow the group's title. */
  size: number
}

/** Home, Site settings, People, Testimonials, Tags, Redirects, Flex pages. */
const SHARED_SIZE = 7

export const SIDEBAR_GROUPS: SidebarGroup[] = [
  {title: 'Developer content', icon: 'code', size: DEVELOPER_LISTS.length},
  {title: 'Maker content', icon: 'cpu', size: MAKER_LISTS.length},
  {title: 'Shared', icon: 'cloud', size: SHARED_SIZE},
]

/** Row number of each group's title in the sidebar, counting from 0. */
export function groupRows(groups: SidebarGroup[] = SIDEBAR_GROUPS): number[] {
  let row = 0
  return groups.map((group) => {
    const at = row
    row += group.size + 1
    return at
  })
}

const GRID = 11

/** An icon as a CSS mask: the 11 pixel master, drawn in the text color. */
export function iconMask(name: PixelIconName): string {
  const path = pixelPath(PIXEL_ICONS[name].masters[GRID]!)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${GRID}" shape-rendering="crispEdges"><path d="${path}"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/**
 * Sanity numbers the sidebar's rows (`data-index`), and a group title is the row's text next to a
 * rule. Only the root list has titled dividers, so the rules can't match anything else.
 */
export function sidebarGroupCss(groups: SidebarGroup[] = SIDEBAR_GROUPS): string {
  const title = (row: number) =>
    `[role="listbox"] > li[data-index="${row}"] [data-ui="Box"]:has(> hr) > [data-ui="Text"]`
  const rows = groupRows(groups)
  const shared = `${rows.map(title).join(',\n')} {
  display: flex;
  align-items: center;
  gap: 8px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}`
  const icons = groups.map(
    (group, index) => `${title(rows[index]!)}::before {
  content: '';
  flex: none;
  width: ${GRID}px;
  height: ${GRID}px;
  background-color: currentColor;
  mask: ${iconMask(group.icon)} center / contain no-repeat;
}`,
  )
  return [shared, ...icons].join('\n\n')
}
