'use client'

import { useSyncExternalStore, type ReactNode } from 'react'

/** Whether the browser has finished parsing the page's HTML (DOMContentLoaded has fired). */
export function pageParsed(readyState: DocumentReadyState): boolean {
  return readyState !== 'loading'
}

/** Calls `onChange` when the page's ready state changes; returns the unsubscribe. */
function subscribeToReadyState(onChange: () => void) {
  document.addEventListener('readystatechange', onChange)
  return () => document.removeEventListener('readystatechange', onChange)
}

const parsedInBrowser = () => pageParsed(document.readyState)
// The server HTML and the first render while hydrating hold the children back.
const parsedOnServer = () => false

/**
 * Renders its children only once the browser has parsed the whole page.
 *
 * It holds back Visual Editing in Draft Mode. Its overlay finds editable text by decoding the stega
 * markers in every text node, and it does that again on every change to the page. A Draft Mode page
 * streams in as HTML, and every piece the parser adds is a change, so on a long post (the BLE post:
 * 3.9 MB of HTML, hundreds of marked text nodes) the overlay rescanned the whole page hundreds of
 * times. That kept the browser busy for 20 seconds and more, and the Studio's Presentation tool
 * gave up with "Could not connect to the preview". Started after parsing, the overlay scans once.
 */
export function AfterPageParsed({ children }: { children: ReactNode }) {
  const parsed = useSyncExternalStore(subscribeToReadyState, parsedInBrowser, parsedOnServer)
  return parsed ? children : null
}
