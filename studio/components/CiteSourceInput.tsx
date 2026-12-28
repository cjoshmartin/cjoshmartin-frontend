import {Select, Text} from '@sanity/ui'
import {type ChangeEvent, useCallback} from 'react'
import {set, unset, useFormValue, type StringInputProps} from 'sanity'

import {bodySources, sourceLabel} from '../lib/sources'

/*
 * The source a Cite points at (SOURCES, docs/sources-spec.md): a list of the body's sources as
 * "n. title". The value is the source's `_key`, so the [n] follows the source when the list is
 * reordered.
 */
export function CiteSourceInput(props: StringInputProps) {
  const {value, onChange, readOnly, elementProps} = props
  const sources = bodySources(useFormValue(['body']))
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => onChange(event.currentTarget.value ? set(event.currentTarget.value) : unset()),
    [onChange],
  )
  if (sources.length === 0) {
    return (
      <Text size={1} muted>
        This body has no Sources block yet. Add one from the Insert menu, then pick its source here.
      </Text>
    )
  }
  return (
    <Select {...elementProps} value={value ?? ''} onChange={handleChange} disabled={readOnly}>
        <option value="">Pick a source…</option>
        {sources.map((item, i) => (
          <option key={item._key} value={item._key}>
            {sourceLabel(item, i + 1)}
          </option>
        ))}
    </Select>
  )
}
