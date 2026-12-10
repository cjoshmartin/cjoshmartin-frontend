import type { ReactNode } from 'react'

/* Date and reading time under a post title, separated by a gray "*" (blogpost.module.css .readTime). */
export interface PostMetaProps {
  /** e.g. ["June 04, 2024", "read in 2 minutes"]. */
  items: ReactNode[]
}

export function PostMeta({ items = [] }: PostMetaProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap' }}>
      {items.map((t, i) => (
        <small key={i} style={{ display: 'inline-flex' }}>
          {t}
          {i < items.length - 1 && <span aria-hidden="true" style={{ color: 'var(--gray-4)', margin: '0 var(--space-2)' }}>*</span>}
        </small>
      ))}
    </div>
  )
}
