import type {InputProps} from 'sanity'

import {FocusOnOpen} from './EditorFocus'
import {VideoConversionDocumentInput} from './VideoConversionWatcher'

/** The form of a whole document, as opposed to one of its fields. */
export function isDocumentForm(props: InputProps): boolean {
  return props.id === 'root' && props.schemaType.type?.name === 'document'
}

/**
 * The Studio's `form.components.input`. Every document's form turns on focus mode when the
 * document opens (EditorFocus), and documents that can hold videos restart stuck conversions
 * (VideoConversionWatcher). Fields are drawn as usual.
 */
export function DocumentInput(props: InputProps) {
  if (!isDocumentForm(props)) return props.renderDefault(props)
  return (
    <>
      <FocusOnOpen />
      <VideoConversionDocumentInput {...props} />
    </>
  )
}
