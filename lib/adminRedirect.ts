/**
 * cjoshmartin.com/admin opens the Studio's Links page in production (REP-280): every link for
 * running the site, behind the Sanity login. The Studio's tool is named `links`
 * (studio/lib/links.ts). Temporary, so the address can change without browsers remembering it.
 */
export const ADMIN_PATH = '/admin'

export const STUDIO_LINKS_PATH = '/production/links'

export function adminRedirect(studioUrl: string) {
  return {
    source: ADMIN_PATH,
    destination: `${studioUrl.replace(/\/+$/, '')}${STUDIO_LINKS_PATH}`,
    permanent: false,
  }
}
