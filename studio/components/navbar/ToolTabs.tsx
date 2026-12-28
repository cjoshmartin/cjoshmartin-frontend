import type {MouseEvent} from 'react'
import {StudioToolMenu, useWorkspace} from 'sanity'
import {useRouter, useRouterState} from 'sanity/router'

import {isPlainClick, isToolPath} from '../../lib/presentation-tab'
import {usePresentationTarget} from './usePresentationTarget'

/** The open tool's name, from Sanity's router. */
export function useActiveToolName(): string | undefined {
  const state = useRouterState()
  return typeof state.tool === 'string' ? state.tool : undefined
}

/**
 * Structure, Presentation, Vision and every tool added later, as text tabs; the open one is filled
 * with the accent (navbar CSS). Sanity's own tool menu draws them, so it still decides which tools
 * show: Schedules, for example, only once scheduled publishing is on.
 *
 * With a post, project or other page open, a plain click on Presentation opens that page in
 * Presentation instead of the home page (lib/presentation-tab.ts).
 */
export function ToolTabs({onChoose, vertical = false}: {onChoose?: () => void; vertical?: boolean}) {
  const {tools} = useWorkspace()
  const active = useActiveToolName()
  const router = useRouter()
  const target = usePresentationTarget()

  const openTargetInPresentation = (event: MouseEvent<HTMLDivElement>) => {
    if (!target || !isPlainClick(event)) return
    const link = (event.target as Element).closest('a')
    if (!link) return
    const toolPath = router.resolvePathFromState({tool: target.toolName})
    if (!isToolPath(new URL(link.href, window.location.href).pathname, toolPath)) return
    // Stops Sanity's link from opening Presentation where it was last.
    event.preventDefault()
    event.stopPropagation()
    router.navigateIntent('edit', target.params)
    onChoose?.()
  }

  return (
    // Sanity's vertical menu doesn't call `closeSidebar`, so a click on any tool link closes the drawer.
    <div
      className="studio-tools"
      data-vertical={vertical || undefined}
      data-testid="studio-tools"
      onClickCapture={openTargetInPresentation}
      onClick={(event) => {
        if (onChoose && (event.target as Element).closest('a')) onChoose()
      }}
    >
      <StudioToolMenu
        activeToolName={active}
        closeSidebar={onChoose ?? (() => undefined)}
        context={vertical ? 'sidebar' : 'topbar'}
        isSidebarOpen={vertical}
        tools={tools}
        // The menu calls this only to fall back to its own default, which is itself.
        renderDefault={(props) => <StudioToolMenu {...props} />}
      />
    </div>
  )
}
