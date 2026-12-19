import {type FormPatch, type ObjectMember, set, unset, type ValidationMarker} from 'sanity'

/**
 * The document title, edited where the editor shows it at the top instead of in a Title field
 * (REP-240 follow-up). components/InlineTitle.tsx draws it; these are its rules.
 */

/** The field the title edits: a document's own `title`. */
export const TITLE_FIELD = 'title'

/** Whether a document type has a title to edit at the top: a `title` field holding text. */
export function hasInlineTitle(schemaType: {fields?: {name: string; type: {jsonType: string}}[]}) {
  return Boolean(
    schemaType.fields?.some(
      (field) => field.name === TITLE_FIELD && field.type.jsonType === 'string',
    ),
  )
}

/** The form's fields without the Title field, which the top of the editor now edits. */
export function withoutTitleField(members: ObjectMember[]): ObjectMember[] {
  return members.filter((member) => !(member.kind === 'field' && member.name === TITLE_FIELD))
}

/** A title is one line: line breaks (from a paste) become spaces. */
export function cleanTitle(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, ' ')
}

/** The change to the document for a typed title. An empty title removes the field. */
export function titlePatch(text: string): FormPatch {
  const title = cleanTitle(text)
  return title ? set(title, [TITLE_FIELD]) : unset([TITLE_FIELD])
}

/** The document's validation messages about the title (for example "Required"). */
export function titleMarkers(markers: ValidationMarker[]): ValidationMarker[] {
  return markers.filter((marker) => marker.path.length === 1 && marker.path[0] === TITLE_FIELD)
}
