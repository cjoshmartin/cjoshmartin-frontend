/*
 * Which section of /design-system the reader is on (REP-278), for the left nav's active link.
 * Pure, so it can be tested without a browser; SectionNav measures the page and calls it.
 */

export interface SectionTop {
  id: string
  /** Distance from the top of the window to the section's top, in px (getBoundingClientRect().top). */
  top: number
}

/** How far down the window a section's top must scroll before it becomes the active one, in px. */
export const ACTIVE_LINE = 120

/**
 * The id of the last section, in page order, whose top has reached `line`. Above the first
 * section that is the first one. At the bottom of the page it is the last one, which may be too
 * short to ever reach the line.
 */
export function activeSectionId(
  sections: readonly SectionTop[],
  { line = ACTIVE_LINE, atBottom = false }: { line?: number; atBottom?: boolean } = {},
): string | undefined {
  if (sections.length === 0) return undefined
  if (atBottom) return sections[sections.length - 1].id
  let active = sections[0].id
  for (const section of sections) {
    if (section.top > line) break
    active = section.id
  }
  return active
}
