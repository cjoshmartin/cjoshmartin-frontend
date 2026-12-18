import './fonts.css'

import {linksCss} from '../components/links/css.ts'
import {navbarCss} from '../components/navbar/css.ts'
import {sidebarGroupCss} from '../structure/groups.ts'
import {baseCss} from './css.ts'
import {editorCss} from './editor-css.ts'
import {ACCENTS} from './tokens.ts'

const STYLE_ID = 'cjoshmartin-studio-theme'

/** All of the Studio's own CSS: the theme, the sidebar groups, the top bar, the editors and Links. */
export function studioCss(): string {
  return [baseCss(ACCENTS.production), sidebarGroupCss(), navbarCss(), editorCss(), linksCss()].join('\n\n')
}

/**
 * Adds the global CSS to the page as soon as the config loads, so the login and loading screens
 * have it too: they render before StudioLayout, and outside any workspace. Does nothing in Node,
 * where the Sanity CLI also loads the config.
 */
export function installStudioCss(): void {
  if (typeof document === 'undefined') return
  const style = document.getElementById(STYLE_ID) ?? document.createElement('style')
  style.id = STYLE_ID
  style.textContent = studioCss()
  // Again on a hot reload: the same element, with the new CSS.
  if (!style.isConnected) document.head.append(style)
}
