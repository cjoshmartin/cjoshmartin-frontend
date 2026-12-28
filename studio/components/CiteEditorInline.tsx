import {Text} from '@sanity/ui'
import {useFormValue, type BlockProps} from 'sanity'

import {bodySources, sourceNumber} from '../lib/sources'

/*
 * A Cite in the body editor (SOURCES, docs/sources-spec.md): "[n]" as on the site, numbered by its
 * source's place in the Sources block, or "[?]" when it points at no source. Sanity's own chip
 * around it keeps the click that opens the form.
 */

/** What the editor shows for a Cite: "[2]", or "[?]" without a source. */
export function citeLabel(n: number | undefined): string {
  return `[${n ?? '?'}]`
}

export function CiteEditorInline(props: BlockProps) {
  const sources = bodySources(useFormValue(['body']))
  const n = sourceNumber(sources, (props.value as {source?: string}).source)
  return props.renderDefault({
    ...props,
    renderPreview: () => (
      <Text size={1} weight="semibold" style={{fontVariantNumeric: 'tabular-nums'}} data-cite-number={n ?? ''}>
        {citeLabel(n)}
      </Text>
    ),
  })
}
