import type {InputProps, ObjectInputProps} from 'sanity'

import {hasInlineTitle, withoutTitleField} from '../lib/inline-title'
import {FocusOnOpen} from './EditorFocus'
import {InlineTitle} from './InlineTitle'
import {VideoConversionDocumentInput} from './VideoConversionWatcher'

/** The form of a whole document, as opposed to one of its fields. */
export function isDocumentForm(props: InputProps): boolean {
  return props.id === 'root' && props.schemaType.type?.name === 'document'
}

/**
 * The Studio's `form.components.input`. Every document's form turns on focus mode when the
 * document opens (EditorFocus), and documents that can hold videos restart stuck conversions
 * (VideoConversionWatcher). Documents with a title have it edited at the top (InlineTitle), so
 * their form leaves out the Title field. Fields are drawn as usual.
 */
export function DocumentInput(props: InputProps) {
  if (!isDocumentForm(props)) return props.renderDefault(props)
  const objectProps = props as ObjectInputProps
  const inlineTitle = hasInlineTitle(objectProps.schemaType)
  const formProps = inlineTitle
    ? {...objectProps, members: withoutTitleField(objectProps.members)}
    : objectProps
  return (
    <>
      <FocusOnOpen />
      {inlineTitle && <InlineTitle inputProps={objectProps} />}
      <VideoConversionDocumentInput {...formProps} />
    </>
  )
}
