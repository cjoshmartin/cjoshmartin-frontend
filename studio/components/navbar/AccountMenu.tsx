import {Box, Stack, Text} from '@sanity/ui'
import {Menu, MenuButton, MenuDivider, MenuItem} from '@sanity/ui/menu'
import {useCurrentUser, UserAvatar, useWorkspace} from 'sanity'

import {HELP_URL, inviteMembersUrl, manageProjectUrl} from '../../lib/navbar.ts'
import {studioIcon} from '../StudioIcon.tsx'

const ExternalIcon = studioIcon('external-link')
const MailIcon = studioIcon('mail')

/** Only project administrators can invite members, as in Sanity's own menu. */
function useCanInvite(): boolean {
  const user = useCurrentUser()
  return !!user?.roles?.some((role) => role.name === 'administrator')
}

/** The account entries: Appearance, Manage project, Invite members, Help and resources, Sign out. */
export function AccountMenuItems() {
  const user = useCurrentUser()
  const {projectId, auth} = useWorkspace()
  const canInvite = useCanInvite()
  return (
    <>
      <Box padding={3}>
        <Stack gap={2}>
          <Text size={1} weight="semibold">
            {user?.name ?? 'Signed in'}
          </Text>
          {user?.email && (
            <Text size={1} muted>
              {user.email}
            </Text>
          )}
        </Stack>
      </Box>
      <MenuDivider />
      <Box paddingX={3} paddingTop={2} paddingBottom={1}>
        <Text size={0} muted>
          Appearance
        </Text>
      </Box>
      {/* The Studio is dark only (REP-240), so this is the one choice and it can't change. */}
      <MenuItem
        text="Dark"
        iconRight={<span className="studio-menu-badge">only option</span>}
        pressed
        aria-disabled
      />
      <MenuDivider />
      <MenuItem
        as="a"
        href={manageProjectUrl(projectId)}
        target="_blank"
        rel="noopener noreferrer"
        icon={ExternalIcon}
        text="Manage project"
        iconRight={<span className="studio-menu-badge">sanity.io/manage</span>}
      />
      {canInvite && (
        <MenuItem
          as="a"
          href={inviteMembersUrl(projectId)}
          target="_blank"
          rel="noopener noreferrer"
          icon={MailIcon}
          text="Invite members"
        />
      )}
      <MenuItem
        as="a"
        href={HELP_URL}
        target="_blank"
        rel="noopener noreferrer"
        icon={ExternalIcon}
        text="Help and resources"
      />
      <MenuDivider />
      <MenuItem text="Sign out" onClick={() => auth.logout?.()} />
    </>
  )
}

/** The square avatar and its menu. The hosted Studio hides it: the Dashboard has its own. */
export function AccountMenu() {
  const user = useCurrentUser()
  return (
    <MenuButton
      id="studio-account-menu"
      button={
        <button
          type="button"
          className="studio-avatar-button"
          aria-label={`Account: ${user?.name ?? 'signed in'}`}
          title={user?.name}
          data-testid="studio-account-button"
        >
          <UserAvatar user="me" size={1} />
        </button>
      }
      menu={
        <Menu className="studio-account-menu">
          <AccountMenuItems />
        </Menu>
      }
      popover={{portal: true, placement: 'bottom-end', constrainSize: true}}
    />
  )
}
