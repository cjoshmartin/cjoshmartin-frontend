import {type StringInputProps, useFormValue} from 'sanity'

import {type SeoDefaults, seoDefaults} from '../lib/seo-defaults'

/** What the site uses for the open document while its SEO fields are empty. */
function useSeoDefaults(): SeoDefaults {
  const type = useFormValue(['_type'])
  const title = useFormValue(['title'])
  const intro = useFormValue(['intro'])
  return seoDefaults({_type: type, title, intro})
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
 * or the site's default description); typing in the field overrides it.
 */
export function SeoTitleInput(props: StringInputProps) {
  return renderWithPlaceholder(props, useSeoDefaults().title)
}

export function SeoDescriptionInput(props: StringInputProps) {
  return renderWithPlaceholder(props, useSeoDefaults().description)
}
