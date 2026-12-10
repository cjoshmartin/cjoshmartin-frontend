/* Blog post outline, from OutlineGenerator in app/blog/[slug]/page.tsx: a sticky 300px bulleted list of the post's headings. */
export interface TableOfContentsProps {
  /** Headings in order. level 1–6 indents 20px per level. */
  headings: { id: string; title: string; level?: number }[]
  /** Sticky offset in px. Default 100. */
  top?: number
}

export function TableOfContents({ headings = [], top = 100 }: TableOfContentsProps) {
  if (headings.length < 1) return null
  return (
    <nav aria-label="On this page">
      <ul style={{ width: 300, listStyle: 'disc', padding: '0 var(--space-4) var(--space-4) 1.25rem', margin: 0, position: 'sticky', top, backgroundColor: 'color-mix(in srgb, var(--background) 85%, transparent)' }}>
        {headings.map(({ id, title, level = 2 }) => (
          <li key={id} style={{ marginLeft: (level - 1) * 20 }}>
            <a href={'#' + id} style={{ color: 'var(--foreground)' }}>{title}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
