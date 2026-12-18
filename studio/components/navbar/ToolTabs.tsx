import {StudioToolMenu, useWorkspace} from 'sanity'
import {useRouterState} from 'sanity/router'

/** The open tool's name, from Sanity's router. */
export function useActiveToolName(): string | undefined {
  const state = useRouterState()
  return typeof state.tool === 'string' ? state.tool : undefined
}

/**
 * Structure, Presentation, Vision and every tool added later, as text tabs; the open one is filled
 * with the accent (navbar CSS). Sanity's own tool menu draws them, so it still decides which tools
 * show: Schedules, for example, only once scheduled publishing is on.
 */
export function ToolTabs({onChoose, vertical = false}: {onChoose?: () => void; vertical?: boolean}) {
  const {tools} = useWorkspace()
  const active = useActiveToolName()
  return (
    // Sanity's vertical menu doesn't call `closeSidebar`, so a click on any tool link closes the drawer.
    <div
      className="studio-tools"
      data-vertical={vertical || undefined}
      data-testid="studio-tools"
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
