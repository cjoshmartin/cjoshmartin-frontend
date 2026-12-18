import {Box, Text} from '@sanity/ui'
import type {InputProps, ObjectInputProps, SlugValue} from 'sanity'

import {pageNote} from '../lib/editor-notes'

/** A grey note under a form or a field. */
function Note({children, marginTop}: {children: string; marginTop: number}) {
  return (
    <Box marginTop={marginTop}>
      <Text size={1} muted>
        {children}
      </Text>
    </Box>
  )
}

/**
 * A document input that adds a grey note under all its fields, from the document's values (the
 * notes in lib/editor-notes.ts). For a document type's `components.input`.
 */
export function withNote(note: (document: Record<string, unknown>) => string) {
  function DocumentInputWithNote(props: ObjectInputProps) {
    return (
      <>
        {props.renderDefault(props)}
        <Note marginTop={5}>{note((props.value ?? {}) as Record<string, unknown>)}</Note>
      </>
    )
  }
  return DocumentInputWithNote
}

/**
 * A slug input that shows the address of the page under it ("Page: /flex/blog"), once there is a
 * slug. For a slug field's `components.input`.
 */
export function withPageNote(path: (slug: string) => string) {
  function SlugInputWithPage(props: InputProps) {
    const note = pageNote(path, (props.value as SlugValue | undefined)?.current)
    return (
      <>
        {props.renderDefault(props)}
        {note && <Note marginTop={2}>{note}</Note>}
      </>
    )
  }
  return SlugInputWithPage
}
