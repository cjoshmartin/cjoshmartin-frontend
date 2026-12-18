import './fonts.css'

import {navbarCss} from '../components/navbar/css.ts'
import {sidebarGroupCss} from '../structure/groups.ts'
import {baseCss} from './css.ts'
import {ACCENTS} from './tokens.ts'

const STYLE_ID = 'cjoshmartin-studio-theme'

/**
 * Adds the global CSS to the page as soon as the config loads, so the login and loading screens
 * have it too: they render before StudioLayout, and outside any workspace. Does nothing in Node,
 * where the Sanity CLI also loads the config.
 */
export function installStudioCss(): void {
  if (typeof document === 'undefined') return
  const style = document.getElementById(STYLE_ID) ?? document.createElement('style')
  style.id = STYLE_ID
  style.textContent = [baseCss(ACCENTS.production), sidebarGroupCss(), navbarCss()].join('\n\n')
  // Again on a hot reload: the same element, with the new CSS.
  if (!style.isConnected) document.head.append(style)
}
