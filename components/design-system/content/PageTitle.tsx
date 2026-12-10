import type { ReactNode } from 'react'

/* Page heading for list pages ("Blog", "Portfolio"): the h1 text sits on a black chip so it reads over the ASCII background. */
export interface PageTitleProps {
  /** Title text. */
  children: ReactNode
}

export function PageTitle({ children }: PageTitleProps) {
  return (
    <h1 style={{ margin: 0 }}>
      <span style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}>{children}</span>
    </h1>
  )
}
