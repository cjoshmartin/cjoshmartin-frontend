import { Tag } from './Tag.tsx'

/* A labelled row of tags, from Tags.tsx: "Technologies:" on a black chip, then "All" and up to 10 tags sorted by count. */
export interface TagFilterProps {
  /** Group label, shown with a trailing colon. */
  title: string
  /** Tag → count. Sorted by count, top 10. */
  tags: Record<string, number>
  /** Active tag; "All" is active when empty. */
  selected?: string | null
  /** Called with the tag, or null for All. */
  onSelect?: (tag: string | null) => void
  /** The filter URL of a tag, or of All (null). Each tag then links there; works in a server component. */
  tagHref?: (tag: string | null) => string
}

export function TagFilter({ title, tags = {}, selected, onSelect, tagHref }: TagFilterProps) {
  const sorted = Object.keys(tags).sort((a, b) => tags[b] - tags[a]).slice(0, 10)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--space-4)' }}>
      <h3 style={{ margin: 0, backgroundColor: 'var(--background)', color: 'var(--foreground)' }}>{title}:</h3>
      {/* Beside the label while 280px are left for it (tags wrap inside), else under it, as on a phone. */}
      <div style={{ flex: '1 1 0%', minWidth: 'min(280px, 100%)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-4)' }}>
        <Tag label="All" active={!selected} href={tagHref?.(null)} onClick={onSelect ? () => onSelect(null) : undefined} />
        {sorted.map((k) => (
          <Tag key={k} label={k} count={tags[k]} active={selected === k} href={tagHref?.(k)} onClick={onSelect ? () => onSelect(k) : undefined} />
        ))}
      </div>
    </div>
  )
}
