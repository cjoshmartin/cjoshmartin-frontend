import type { ReactNode } from 'react'

/* Sticky notice bar, from app/components/UnlistedBanner (replaced by this in REP-242). White with black bold text (the system has no red). */
export interface BannerProps {
  /** Message. Defaults to the unlisted-page notice. */
  children?: ReactNode
  /** Stick to the top. Default true. */
  sticky?: boolean
}

export function Banner({ children = 'This page is unlisted. It is not publically available, and only viewable with link shared.', sticky = true }: BannerProps) {
  return (
    <div role="status" style={{ position: sticky ? 'sticky' : 'static', top: 0, left: 0, zIndex: 4, width: '100%', padding: 'var(--space-4)', fontSize: 'var(--text-nav)', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--surface-paper)', color: 'var(--on-surface-light)' }}>
      <b><p style={{ margin: 0 }}>{children}</p></b>
    </div>
  )
}
