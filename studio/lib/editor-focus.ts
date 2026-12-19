/**
 * When opening a document turns on Sanity's focus mode (REP-240 follow-up). The component that
 * does it is components/EditorFocus.tsx; this file has no Sanity imports, so tests can load it
 * before a DOM exists.
 */

/** Sanity's own breakpoint: under it, Structure already shows one pane at a time. */
export const FOCUS_MIN_WIDTH = 600
export const FOCUS_MEDIA_QUERY = `(min-width: ${FOCUS_MIN_WIDTH}px)`

export interface FocusState {
  /** Sanity's focus toggle; only Structure's document panes have one (not Presentation's). */
  canFocus: boolean
  /** The pane is in focus mode already. */
  maximized: boolean
  /** The screen is at least FOCUS_MIN_WIDTH wide. */
  wide: boolean
}

/** Whether a document that just opened goes into focus mode. */
export function shouldFocus({canFocus, maximized, wide}: FocusState): boolean {
  return canFocus && wide && !maximized
}
