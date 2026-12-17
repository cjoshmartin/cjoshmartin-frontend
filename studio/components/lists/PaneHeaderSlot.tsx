import {type ReactNode, useLayoutEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'

/**
 * Finds the box of buttons in Sanity's pane header: the ancestor of the header's last button that
 * sits next to the title. The last one, because on phones the header starts with a back button
 * before the title. Sanity marks the header but not its parts, so this goes by structure.
 */
export function headerActions(pane: Element | null | undefined): HTMLElement | null {
  const header = pane?.querySelector('[data-testid="pane-header"]')
  const title = header?.querySelector('[data-ui="Text"]')
  const buttons = header?.querySelectorAll<HTMLElement>('a, button')
  let actions = buttons?.[buttons.length - 1] ?? null
  if (!header || !title || !actions) return null
  while (actions.parentElement && !actions.parentElement.contains(title)) {
    if (actions.parentElement === header) return null
    actions = actions.parentElement
  }
  return actions.parentElement ? actions : null
}

/** Below this pane width, header controls drop their text so the pane's title stays readable. */
export const COMPACT_HEADER_WIDTH = 420

export function isCompactHeader(width: number): boolean {
  return width > 0 && width < COMPACT_HEADER_WIDTH
}

/**
 * Puts its children into the header of the pane it is in, before the header's buttons, so a list's
 * title, sort button and `+` share one row. If Sanity's header markup changes and the place can't
 * be found, the children show on their own row at the top of the pane instead.
 *
 * `children` gets `compact`: true while the pane is narrower than `COMPACT_HEADER_WIDTH`.
 */
export function PaneHeaderSlot({children}: {children: (compact: boolean) => ReactNode}) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [target, setTarget] = useState<HTMLElement | null | undefined>(undefined)
  const [compact, setCompact] = useState(false)

  useLayoutEffect(() => {
    const pane = anchor.current?.closest<HTMLElement>('[data-ui="Pane"]')
    let observer: ResizeObserver | undefined
    if (pane && typeof ResizeObserver !== 'undefined') {
      setCompact(isCompactHeader(pane.getBoundingClientRect().width))
      observer = new ResizeObserver(([entry]) => {
        if (entry) setCompact(isCompactHeader(entry.contentRect.width))
      })
      observer.observe(pane)
    }
    const actions = headerActions(pane)
    if (!actions?.parentElement) {
      setTarget(null)
      return () => observer?.disconnect()
    }
    const slot = document.createElement('div')
    slot.className = 'studio-pane-header-slot'
    actions.parentElement.insertBefore(slot, actions)
    setTarget(slot)
    return () => {
      observer?.disconnect()
      slot.remove()
    }
  }, [])

  return (
    <>
      <span ref={anchor} hidden />
      {target === null && <div className="studio-pane-header-fallback">{children(compact)}</div>}
      {target && createPortal(children(compact), target)}
    </>
  )
}
