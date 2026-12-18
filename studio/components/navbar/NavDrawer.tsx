import {Box, Dialog, Stack, Text} from '@sanity/ui'
import {Menu} from '@sanity/ui/menu'
import type {ReactNode} from 'react'
import {CapabilityGate, type NavbarAction, ReleasesNav} from 'sanity'

import {AccountMenuItems} from './AccountMenu.tsx'
import {NavbarActions} from './TopBar.tsx'
import {ToolTabs} from './ToolTabs.tsx'
import {WorkspaceMenuItems} from './WorkspaceMenu.tsx'

function Section({title, children}: {title: string; children: ReactNode}) {
  return (
    <Stack gap={2} className="studio-drawer__section">
      <Box paddingX={3}>
        <Text size={0} muted className="studio-drawer__title">
          {title}
        </Text>
      </Box>
      {children}
    </Stack>
  )
}

/**
 * The menu drawer under 1200px: the tools, the workspaces, and on phones the perspective menu,
 * then Sanity's drawer actions and the account entries. It closes after you choose.
 */
export function NavDrawer({
  open,
  onClose,
  actions,
  showPerspective,
}: {
  open: boolean
  onClose: () => void
  actions?: NavbarAction[]
  showPerspective: boolean
}) {
  if (!open) return null
  return (
    <Dialog
      id="studio-nav-drawer"
      className="studio-drawer"
      header="Menu"
      onClose={onClose}
      onClickOutside={onClose}
      position="fixed"
      width={0}
      data-testid="studio-nav-drawer"
    >
      <Stack gap={4} paddingY={3}>
        <Section title="Tools">
          <ToolTabs vertical onChoose={onClose} />
        </Section>
        <Section title="Workspace">
          <Menu>
            <WorkspaceMenuItems onChoose={onClose} />
          </Menu>
        </Section>
        {showPerspective && (
          <Section title="Perspective">
            <Box paddingX={2}>
              <ReleasesNav fullWidth withReleasesToolButton={false} />
            </Box>
          </Section>
        )}
        {actions?.some((action) => action.location === 'sidebar') && (
          <Stack gap={1} paddingX={2}>
            <NavbarActions actions={actions} location="sidebar" />
          </Stack>
        )}
        <CapabilityGate capability="globalUserMenu">
          <Section title="Account">
            <Menu>
              <AccountMenuItems />
            </Menu>
          </Section>
        </CapabilityGate>
      </Stack>
    </Dialog>
  )
}
