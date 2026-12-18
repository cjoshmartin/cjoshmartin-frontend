import {Button, PortalProvider} from '@sanity/ui'
import {useCallback, useContext, useEffect, useMemo, useRef} from 'react'
import {SearchDialog, SearchPopover, SearchProvider, usePerspective} from 'sanity'
import {NavbarContext} from 'sanity/_singletons'

import {searchShortcut} from '../../lib/navbar.ts'
import {studioIcon} from '../StudioIcon.tsx'

const SearchIcon = studioIcon('search')

/**
 * Where the search panel goes, as CSS variables that `css.ts` reads: under the box, lined up with
 * its right edge, as in the mockup. Sanity's own panel is centered on the page.
 */
function useAnchorPanel(box: HTMLElement | null, active: boolean) {
  useEffect(() => {
    if (!box || !active) return undefined
    const root = document.documentElement
    const place = () => {
      const rect = box.getBoundingClientRect()
      root.style.setProperty('--studio-search-top', `${Math.round(rect.bottom + 6)}px`)
      root.style.setProperty('--studio-search-right', `${Math.round(window.innerWidth - rect.right)}px`)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [box, active])
}

/**
 * The search box, or only its icon on small screens. Both open Sanity's own search, restyled:
 * a panel under the box, or full screen on phones and tablets. Sanity's search binds `⌘K` /
 * `Ctrl K` itself, so the shortcut keeps working.
 */
export function SearchBox({box, fullscreen}: {box: boolean; fullscreen: boolean}) {
  const {
    onSearchFullscreenOpenChange,
    onSearchOpenChange,
    searchFullscreenOpen,
    searchFullscreenPortalEl,
    searchOpen,
  } = useContext(NavbarContext)
  const {perspectiveStack} = usePerspective()
  const boxRef = useRef<HTMLButtonElement>(null)
  useAnchorPanel(boxRef.current, box && searchOpen)

  // Like Sanity's navbar: when the screen changes size, close the kind of search that no longer
  // fits (the panel on phones and tablets, full screen from 900px).
  useEffect(() => {
    if (fullscreen) onSearchOpenChange(false)
    else onSearchFullscreenOpenChange(false)
  }, [fullscreen, onSearchOpenChange, onSearchFullscreenOpenChange])
  const shortcut = useMemo(
    () => searchShortcut(typeof navigator === 'undefined' ? '' : navigator.platform),
    [],
  )

  const open = useCallback(
    () => (fullscreen ? onSearchFullscreenOpenChange(true) : onSearchOpenChange(true)),
    [fullscreen, onSearchFullscreenOpenChange, onSearchOpenChange],
  )
  const close = useCallback(
    () => (fullscreen ? onSearchFullscreenOpenChange(false) : onSearchOpenChange(false)),
    [fullscreen, onSearchFullscreenOpenChange, onSearchOpenChange],
  )

  return (
    <div className="studio-search" data-box={box || undefined}>
      {box ? (
        <button
          ref={boxRef}
          type="button"
          className="studio-search__box"
          onClick={open}
          aria-label={`Search (${shortcut})`}
          data-testid="studio-search-box"
        >
          <span className="studio-search__placeholder">Search</span>
          <kbd className="studio-search__shortcut">{shortcut}</kbd>
        </button>
      ) : (
        <Button
          icon={SearchIcon}
          mode="bleed"
          onClick={open}
          aria-label="Search"
          title="Search"
          data-testid="studio-search-icon"
        />
      )}
      <SearchProvider fullscreen={fullscreen}>
        {fullscreen ? (
          <PortalProvider element={searchFullscreenPortalEl}>
            <SearchDialog
              onClose={close}
              onOpen={open}
              open={searchFullscreenOpen}
              previewPerspective={perspectiveStack}
            />
          </PortalProvider>
        ) : (
          <SearchPopover
            onClose={close}
            onOpen={open}
            open={searchOpen}
            previewPerspective={perspectiveStack}
          />
        )}
      </SearchProvider>
    </div>
  )
}
