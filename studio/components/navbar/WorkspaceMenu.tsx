import {Box, Text} from '@sanity/ui'
import {Menu, MenuButton, MenuDivider, MenuItem} from '@sanity/ui/menu'
import {createElement} from 'react'
import {useActiveWorkspace, useWorkspaces} from 'sanity'

import {WORKSPACE_NOTE} from '../../lib/navbar.ts'
import {studioIcon} from '../StudioIcon.tsx'

const ChevronDown = studioIcon('chevron-down')

/** Both workspaces, the open one marked "current", and the design's note. */
export function WorkspaceMenuItems({onChoose}: {onChoose?: () => void}) {
  const workspaces = useWorkspaces()
  const {activeWorkspace, setActiveWorkspace} = useActiveWorkspace()
  return (
    <>
      {workspaces.map((workspace) => {
        const current = workspace.name === activeWorkspace.name
        return (
          <MenuItem
            key={workspace.name}
            icon={workspace.icon}
            text={workspace.subtitle ?? workspace.title}
            iconRight={current ? <span className="studio-menu-badge">current</span> : undefined}
            pressed={current}
            onClick={() => {
              onChoose?.()
              if (!current) setActiveWorkspace(workspace.name)
            }}
          />
        )
      })}
      <MenuDivider />
      <Box padding={3}>
        <Text size={1} muted>
          {WORKSPACE_NOTE}
        </Text>
      </Box>
    </>
  )
}

/**
 * The workspace button: the open workspace's icon, "cjoshmartin.com" and its subtitle, in a
 * bordered box. On phones only the icon shows.
 */
export function WorkspaceMenu({showName}: {showName: boolean}) {
  const {activeWorkspace} = useActiveWorkspace()
  const label = `${activeWorkspace.title}, ${activeWorkspace.subtitle ?? ''}`.trim()
  return (
    <MenuButton
      id="studio-workspace-menu"
      button={
        <button
          type="button"
          className="studio-workspace-button"
          aria-label={`Workspace: ${label}`}
          title={label}
          data-testid="studio-workspace-button"
        >
          <span className="studio-workspace-button__icon" aria-hidden>
            {activeWorkspace.icon}
          </span>
          {showName && (
            <span className="studio-workspace-button__name">
              <strong>{activeWorkspace.title}</strong>
              <span>{activeWorkspace.subtitle}</span>
            </span>
          )}
          {showName && createElement(ChevronDown, {className: 'studio-workspace-button__chevron'})}
        </button>
      }
      menu={
        <Menu className="studio-workspace-menu">
          <WorkspaceMenuItems />
        </Menu>
      }
      popover={{portal: true, placement: 'bottom-start', constrainSize: true}}
    />
  )
}
