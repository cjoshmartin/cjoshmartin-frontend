import {Button, Layer} from '@sanity/ui'
import {useCallback, useContext, useState} from 'react'
import {CapabilityGate, type NavbarAction, ReleasesNav} from 'sanity'
import {NavbarContext} from 'sanity/_singletons'

import {studioIcon} from '../StudioIcon.tsx'
import {AccountMenu} from './AccountMenu.tsx'
import {CreateMenu} from './CreateMenu.tsx'
import {NavDrawer} from './NavDrawer.tsx'
import {SearchBox} from './SearchBox.tsx'
import {ToolTabs} from './ToolTabs.tsx'
import {useNavbarLayout} from './useNavbarLayout.ts'
import {WorkspaceMenu} from './WorkspaceMenu.tsx'

const MenuIcon = studioIcon('menu-2')

/**
 * Sanity's navbar actions for one place: `topbar` ones (such as Tasks) in the bar, `sidebar` ones
 * in the drawer, as Sanity's own navbar does.
 */
export function NavbarActions({
  actions,
  location = 'topbar',
}: {
  actions?: NavbarAction[]
  location?: NavbarAction['location']
}) {
  return (
    <>
      {actions
        ?.filter((action) => action.location === location)
        .map((action) => {
          if (action.render) {
            const Render = action.render
            return <Render key={action.name} />
          }
          return (
            <Button
              key={action.name}
              icon={action.icon}
              mode="bleed"
              onClick={action.onAction}
              selected={action.selected}
              aria-label={action.title}
              title={action.title}
              text={location === 'sidebar' ? action.title : undefined}
              justify={location === 'sidebar' ? 'flex-start' : undefined}
            />
          )
        })}
    </>
  )
}

/**
 * The design's top bar: workspace, "+ Create" and the tools on the left; search, Sanity's
 * perspective menu, its actions (Tasks) and the account menu on the right. Under 1200px the tools
 * and the account entries move into a drawer behind the menu button.
 */
export function TopBar({actions}: {actions?: NavbarAction[]}) {
  const layout = useNavbarLayout()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const {searchFullscreenOpen} = useContext(NavbarContext)

  // The same layer as Sanity's own navbar: its menus and the search panel sit above the panes,
  // and the bar stays at the top while full-screen search is open.
  return (
    <Layer
      zOffset={100}
      className="studio-topbar-layer"
      data-search-open={searchFullscreenOpen || undefined}
    >
        <header className="studio-topbar" data-testid="studio-topbar" data-size={layout.size}>
          <div className="studio-topbar__start">
            {layout.menuButton && (
              <Button
                className="studio-topbar__menu"
                icon={MenuIcon}
                mode="bleed"
                aria-label="Open the menu"
                title="Menu"
                onClick={() => setDrawerOpen(true)}
              />
            )}
            <WorkspaceMenu showName={layout.workspaceName} />
            <CreateMenu showLabel={layout.createLabel} variant={layout.createMenu} />
            {layout.toolsInBar && <ToolTabs />}
          </div>
          <div className="studio-topbar__end">
            <SearchBox box={layout.searchBox} fullscreen={layout.searchFullscreen} />
            {layout.perspectiveInBar && <ReleasesNav withReleasesToolButton={false} />}
            <NavbarActions actions={actions} />
            {layout.accountMenu && (
              <CapabilityGate capability="globalUserMenu">
                <AccountMenu />
              </CapabilityGate>
            )}
          </div>
        </header>
        {layout.menuButton && (
          <NavDrawer
            open={drawerOpen}
            onClose={closeDrawer}
            actions={actions}
            showPerspective={!layout.perspectiveInBar}
          />
        )}
    </Layer>
  )
}
