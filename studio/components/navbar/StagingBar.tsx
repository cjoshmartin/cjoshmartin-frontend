import {useRouterState} from 'sanity/router'

import {productionPath, STAGING_BAR_TEXT} from '../../lib/navbar.ts'
import {useNavbarLayout} from './useNavbarLayout.ts'

/** The current page's path in production. Re-reads it whenever Sanity's router moves. */
function useProductionHref(): string {
  // Subscribing re-renders this bar on every navigation, so the link follows the open page.
  useRouterState()
  if (typeof window === 'undefined') return '/production'
  const {pathname, search, hash} = window.location
  return productionPath(pathname, search, hash)
}

/**
 * The white bar under the top bar in the staging workspace, so staging can't be mistaken for
 * production. "Open in production" opens the same list or document there.
 */
export function StagingBar() {
  const {stagingBarFull} = useNavbarLayout()
  const href = useProductionHref()
  return <StagingBarView full={stagingBarFull} href={href} />
}

/** The staging bar itself: the full text from 900px, the short one under it. */
export function StagingBarView({full, href}: {full: boolean; href: string}) {
  return (
    <div className="studio-staging-bar" role="note" data-testid="staging-bar">
      <p className="studio-staging-bar__text">
        <strong>{STAGING_BAR_TEXT.title}</strong>
        {full && <span> {STAGING_BAR_TEXT.detail}</span>}
      </p>
      <a className="studio-staging-bar__link" href={href}>
        [ {full ? STAGING_BAR_TEXT.link : STAGING_BAR_TEXT.shortLink} ]
      </a>
    </div>
  )
}
