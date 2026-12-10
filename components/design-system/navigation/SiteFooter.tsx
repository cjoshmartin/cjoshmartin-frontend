/*
 * Site footer, from app/components/layout/Footer.tsx (replaced by this in REP-242): one centered line on a black chip over the
 * ASCII background. The "clanker" link opens in a new tab, as on the site since REP-271 (after the
 * export was made).
 */
export interface SiteFooterProps {
  /** Copyright year. Default: current year. */
  year?: number
}

export function SiteFooter({ year = new Date().getFullYear() }: SiteFooterProps) {
  return (
    <footer style={{ width: '100%' }}>
      <p style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', margin: 0 }}>
        <span style={{ padding: 'var(--space-4)' }}>
          <span style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}>
            <s>Hand</s>made by a <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer">clanker</a> and{' '}
            <a href="https://github.com/cjoshmartin" target="_blank">@cjoshmartin</a>, with{' '}
            <a href="https://nextjs.org/" target="_blank">Next.js</a> and{' '}
            <a href="https://www.sanity.io/" target="_blank">Sanity</a> (©{year})
          </span>
        </span>
      </p>
    </footer>
  )
}
