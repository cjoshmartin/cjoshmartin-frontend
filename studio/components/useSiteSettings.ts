import {type Path, useEditState, useFormValue} from 'sanity'

import {
  isStaticPage,
  type SiteSeo,
  type SiteSettingsValue,
  siteSeo,
  type StaticPage,
} from '../lib/seo-defaults'
import {SITE_SETTINGS_ID} from '../schemaTypes/constants'

/**
 * The site-wide values from Site settings that the SEO defaults and the preview use. Inside the
 * Site settings document, its own values as they are edited; in any other document, the published
 * Site settings, which is what the site reads (its draft only before it is first published).
 */
export function useSiteSeo(): SiteSeo {
  const document = useFormValue([]) as (SiteSettingsValue & {_type?: unknown}) | undefined
  const {published, draft} = useEditState(SITE_SETTINGS_ID, 'siteSettings', 'low')
  const settings =
    document?._type === 'siteSettings'
      ? document
      : ((published ?? draft) as SiteSettingsValue | null)
  return siteSeo(settings)
}

/** The page an `seo` field at `path` describes, when it is one of Site settings' Pages fields. */
export function useStaticPage(path: Path): StaticPage | undefined {
  const type = useFormValue(['_type'])
  const field = path[0]
  return type === 'siteSettings' && isStaticPage(field) ? field : undefined
}
