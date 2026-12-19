import {Box, Card, Stack, Text} from '@sanity/ui'
import {type ChangeEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef} from 'react'
import type {ObjectInputProps} from 'sanity'

import {cleanTitle, TITLE_FIELD, titleMarkers, titlePatch} from '../lib/inline-title'
import {useOptionalDocumentPane} from './EditorFocus'

/**
 * The document title at the top of the editor is where you type it (REP-240 follow-up): a text
 * box in the title's pixel font, in place of Sanity's title and the form's Title field
 * (DocumentInput leaves that field out). It stays above the tabs, so it can be changed from any
 * of them. The rules are in lib/inline-title.ts and the look in theme/editor-css.ts.
 */
export function InlineTitle({inputProps}: {inputProps: ObjectInputProps}) {
  const {members, onChange, onPathFocus, readOnly, value, focusPath} = inputProps
  const pane = useOptionalDocumentPane()
  const ref = useRef<HTMLTextAreaElement>(null)

  const title = typeof value?.[TITLE_FIELD] === 'string' ? (value[TITLE_FIELD] as string) : ''
  const member = members.find((item) => item.kind === 'field' && item.name === TITLE_FIELD)
  const fieldReadOnly = member?.kind === 'field' ? member.field.readOnly : false
  const locked = Boolean(readOnly || fieldReadOnly)
  // The pane knows the whole document's validation; the field's own only while its tab is open.
  const markers = pane
    ? titleMarkers(pane.validation)
    : member?.kind === 'field'
      ? member.field.validation
      : []
  const hasError = markers.some((marker) => marker.level === 'error')

  // The box grows with the title, and with the pane getting narrower.
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return undefined
    const fit = () => {
      box.style.height = 'auto'
      box.style.height = `${box.scrollHeight}px`
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [title])

  // Sanity puts the cursor in the title field from its pane header and its validation list.
  const focusKey = focusPath.join('.')
  useEffect(() => {
    if (focusKey === TITLE_FIELD && document.activeElement !== ref.current) ref.current?.focus()
  }, [focusKey])

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) =>
    onChange(titlePatch(event.target.value))
  // A title is one line: Enter leaves the box instead of starting a new line.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.currentTarget.blur()
    }
  }

  return (
    <Stack data-testid="inline-title" gap={3}>
      <textarea
        ref={ref}
        aria-label="Title"
        aria-invalid={hasError || undefined}
        placeholder="Untitled"
        rows={1}
        spellCheck
        readOnly={locked}
        value={cleanTitle(title)}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => onPathFocus([TITLE_FIELD])}
        onBlur={() => pane?.onBlur([TITLE_FIELD])}
      />
      {markers.length > 0 && (
        <Box>
          {markers.map((marker) => (
            <Card
              key={`${marker.level}:${marker.message}`}
              data-testid="inline-title-validation"
              tone={marker.level === 'error' ? 'critical' : 'caution'}
              padding={2}
              radius={1}
              border
            >
              <Text size={1}>{marker.message}</Text>
            </Card>
          ))}
        </Box>
      )}
    </Stack>
  )
}
