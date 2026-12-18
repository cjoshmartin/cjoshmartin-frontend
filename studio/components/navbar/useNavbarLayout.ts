import {useSyncExternalStore} from 'react'

import {
  NAVBAR_BREAKPOINTS,
  type NavbarLayout,
  navbarLayout,
  type NavbarSize,
  navbarSize,
} from '../../lib/navbar.ts'

const QUERIES = Object.values(NAVBAR_BREAKPOINTS).map((width) => `(min-width: ${width}px)`)

function subscribe(onChange: () => void): () => void {
  const lists = QUERIES.map((query) => window.matchMedia(query))
  for (const list of lists) list.addEventListener('change', onChange)
  return () => {
    for (const list of lists) list.removeEventListener('change', onChange)
  }
}

function currentSize(): NavbarSize {
  return navbarSize(window.innerWidth)
}

/** The window's size class. It changes only when the window crosses one of Sanity's breakpoints. */
export function useNavbarSize(): NavbarSize {
  return useSyncExternalStore(subscribe, currentSize, () => 'laptop')
}

/** What the top bar shows at the window's current width. */
export function useNavbarLayout(): NavbarLayout & {size: NavbarSize} {
  const size = useNavbarSize()
  return {size, ...navbarLayout(size)}
}
