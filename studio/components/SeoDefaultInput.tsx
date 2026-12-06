import {type Path, type StringInputProps, useFormValue} from 'sanity'

import {type SeoDefaults, seoDefaults} from '../lib/seo-defaults'
import {useSiteSeo, useStaticPage} from './useSiteSettings'

/** What the site uses for the `seo` field at `path` while its fields are empty. */
function useSeoDefaults(path: Path): SeoDefaults {
  const type = useFormValue(['_type'])
  const title = useFormValue(['title'])
  const intro = useFormValue(['intro'])
  const site = useSiteSeo()
  // The `seo` object is the parent of the title or description input.
  const staticPage = useStaticPage(path.slice(0, -1))
  return seoDefaults({_type: type, title, intro}, site, staticPage)
}

function renderWithPlaceholder(props: StringInputProps, placeholder: string | undefined) {
  return props.renderDefault({
    ...props,
    elementProps: {
      ...props.elementProps,
      placeholder: placeholder ?? props.elementProps.placeholder,
    },
  })
}

/**
 * Inputs of `seo.title` and `seo.description`: the usual input, showing in grey what the site uses
 * while the field is empty. The default follows the document as it is edited (its title, its intro,
 * or the site description from Site settings); typing in the field overrides it.
 */
export function SeoTitleInput(props: StringInputProps) {
  return renderWithPlaceholder(props, useSeoDefaults(props.path).title)
}

export function SeoDescriptionInput(props: StringInputProps) {
  return renderWithPlaceholder(props, useSeoDefaults(props.path).description)
}
