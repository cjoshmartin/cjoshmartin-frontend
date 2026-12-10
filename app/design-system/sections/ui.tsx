import type { CSSProperties, ReactNode } from 'react'

/*
 * Layout helpers of the /design-system page, from the export's preview/Foundations.jsx and
 * preview/demos.jsx: a labelled specimen, a wrapping row, a titled block and a color swatch.
 */

export const lbl: CSSProperties = { fontSize: 'var(--text-caption)', color: 'var(--gray-5)' }

export function Row({ children, gap = 16, align = 'center' }: { children: ReactNode; gap?: number; align?: CSSProperties['alignItems'] }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap, alignItems: align }}>{children}</div>
}

/** A demo with its label below it. */
export function Spec({ label, children, style }: { label: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, ...style }}>
      {children}
      <span style={lbl}>{label}</span>
    </div>
  )
}

/** A full-width demo (the export's `alignSelf: "stretch", alignItems: "stretch"`). */
export const stretch: CSSProperties = { alignSelf: 'stretch', alignItems: 'stretch' }

export function Block({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 32 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 'var(--text-16)' }}>{title}</h3>
      {children}
      {note && <div style={lbl}>{note}</div>}
    </div>
  )
}

export function Sw({ c, name, val, ring }: { c: string; name: string; val: string; ring?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
      <div style={{ height: 56, background: c, outline: ring ? '1px solid var(--gray-3)' : 'none', outlineOffset: -1 }}></div>
      <b style={{ fontSize: 12 }}>{name}</b>
      <span style={lbl}>{val}</span>
    </div>
  )
}

export const grid = (n: number): CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${n}px, 1fr))`, gap: 12 })

/** Shown in place of a live demo when Sanity has no matching published document. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p data-empty-note="" style={{ ...lbl, margin: 0 }}>
      {children}
    </p>
  )
}

/** "from <title>": which Sanity document a live demo shows. */
export function From({ title, href }: { title: string; href?: string }) {
  return (
    <>
      {' · from '}
      {href ? (
        <a href={href} style={{ color: 'var(--gray-6)' }}>
          {title}
        </a>
      ) : (
        title
      )}
    </>
  )
}
