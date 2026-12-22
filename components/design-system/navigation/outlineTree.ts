/*
 * A post's flat list of headings as a tree, for TableOfContents: each heading sits under the
 * nearest heading before it with a lower level. Skipped levels don't add depth, so an h4 straight
 * after an h2 is one step in, the same as an h3 would be.
 */

export interface OutlineNode<T> {
  heading: T
  children: OutlineNode<T>[]
}

/** Nests headings by level (1–6, default 2). Headings with no lower-level heading before them are the roots. */
export function outlineTree<T extends { level?: number }>(headings: readonly T[]): OutlineNode<T>[] {
  const roots: OutlineNode<T>[] = []
  const open: { level: number; node: OutlineNode<T> }[] = []

  for (const heading of headings) {
    const level = heading.level ?? 2
    const node: OutlineNode<T> = { heading, children: [] }
    while (open.length > 0 && open[open.length - 1]!.level >= level) open.pop()
    const parent = open[open.length - 1]
    ;(parent ? parent.node.children : roots).push(node)
    open.push({ level, node })
  }

  return roots
}

/** The ids from a root down to the heading `id`, the heading included. Empty when it isn't in the tree. */
export function outlinePath<T extends { id: string }>(nodes: readonly OutlineNode<T>[], id: string | null | undefined): string[] {
  if (!id) return []
  for (const node of nodes) {
    if (node.heading.id === id) return [id]
    const below = outlinePath(node.children, id)
    if (below.length > 0) return [node.heading.id, ...below]
  }
  return []
}
