import {useEffect} from 'react'
import {useDocumentPane} from 'sanity/structure'

import {FOCUS_MEDIA_QUERY, shouldFocus} from '../lib/editor-focus'

/**
 * Opening a document turns on Sanity's focus mode (REP-240 follow-up): the lists to its left
 * fold away and the editor takes the whole width. It's Sanity's own "Enter focus mode" button,
 * pressed once when the document opens. Its "Exit focus mode" button brings the lists back, and
 * so does closing the document (× or the breadcrumb above the title). The rule is in
 * lib/editor-focus.ts.
 */

/** The document pane, or null where there is none (a form outside Structure and Presentation). */
export function useOptionalDocumentPane(): ReturnType<typeof useDocumentPane> | null {
  try {
    // useDocumentPane only reads a context and throws when it's missing, so the hook order stays
    // the same either way.
    return useDocumentPane()
  } catch {
    return null
  }
}

/** Put in a document's form: turns focus mode on when the document opens. Draws nothing. */
export function FocusOnOpen() {
  const pane = useOptionalDocumentPane()
  const paneKey = pane?.paneKey
  const toggle = pane?.onSetMaximizedPane
  const maximized = pane?.maximized ?? false

  useEffect(() => {
    if (!paneKey) return
    const focus = shouldFocus({
      canFocus: Boolean(toggle),
      maximized,
      wide: window.matchMedia(FOCUS_MEDIA_QUERY).matches,
    })
    if (focus) toggle?.()
    // Only when a document opens (Sanity's pane key names the document): not again when Josh
    // leaves focus mode, which keeps the same document open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paneKey])

  return null
}
