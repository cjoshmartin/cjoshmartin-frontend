/*
 * Which heading the reader is in, for TableOfContents' followScroll: the last heading whose top has
 * passed the reading line. No DOM here, so it can be tested; the component measures the headings.
 */

/**
 * Where the reading line sits, in px from the top of the window: 40px below the 100px a heading's
 * #anchor leaves above it (RichText's scroll margin, under the sticky header). So the heading a link
 * jumps to is the current one, even when the next heading is close below it.
 */
export const READING_LINE = 140

/**
 * The current heading, from each heading's distance (px) from the top of the window, in page order.
 * null above the first heading. At the bottom of the page, where the last headings can never reach
 * the line, it's the last heading that has come into view.
 */
export function currentHeading(
  headings: readonly { id: string; top: number }[],
  { line, viewportHeight, atBottom }: { line: number; viewportHeight: number; atBottom: boolean },
): string | null {
  let current: string | null = null
  for (const { id, top } of headings) {
    if (top > (atBottom ? viewportHeight : line)) break
    current = id
  }
  return current
}
