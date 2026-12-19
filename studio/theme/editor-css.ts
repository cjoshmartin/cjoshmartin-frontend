/**
 * The document editors' CSS (REP-240, phase 5): the title in the pixel font (edited in place where
 * the document has a title), tabs with an accent line, a left-aligned form that fills its pane,
 * names side by side, SEO and Migration as titled boxes, "No document selected" next to a list,
 * the Presentation frame and the dialogs' warnings.
 *
 * Sanity has no setting for these, so the rules target its markup: the `data-testid` and
 * `data-ui` hooks in SANITY_HOOKS. test/editor-css.test.ts checks that Sanity's code still has
 * each of them, so a Sanity update that renames one fails the tests instead of quietly undoing
 * the look. `--studio-accent` is the open workspace's accent (StudioLayout sets it).
 */
import {COLORS, DISPLAY_FAMILY, MONO_FAMILY, PANEL} from './tokens.ts'

/** The hooks in Sanity's markup that the rules below rely on. */
export const SANITY_HOOKS = {
  documentTitle: 'document-panel-document-title',
  formScroller: 'document-panel-scroller',
  groupTab: 'group-tab-',
  fieldset: 'fieldset-',
  field: 'field-',
  paneLayout: 'PaneLayout',
  documentPane: 'document-pane',
  presentationRoot: 'presentation-root',
  bodyEditor: 'pt-editor',
} as const

/** Sanity's phone breakpoint: under it, panes stack and the names go under each other. */
const PHONE_MAX = '599.98px'

const TITLE = `[data-testid="${SANITY_HOOKS.documentTitle}"]`
/** The title text box at the top of a document (components/InlineTitle.tsx). */
const INLINE_TITLE = '[data-testid="inline-title"]'
const TAB = `[data-ui="Tab"][data-testid^="${SANITY_HOOKS.groupTab}"]`
const NAME_FIELDSET = `fieldset[data-testid="${SANITY_HOOKS.fieldset}name"]`
const PANE_LAYOUT = `[data-ui="${SANITY_HOOKS.paneLayout}"]`
/** A list that is the last open pane (not the first, the Content list, and not a document). */
const LAST_LIST = `[data-pane-index]:not(:first-child):not([data-testid="${SANITY_HOOKS.documentPane}"]):last-child`

/** The text area of a rich text field (the body), and each paragraph or block in it. */
const BODY_BLOCK = `[data-testid="${SANITY_HOOKS.bodyEditor}"] [data-pt-editor] > [data-pt-block]`

/** Fields drawn as a box with its title in the top border (the design's SEO and Migration). */
export const BOXED_FIELDS = ['seo', 'legacy'] as const

export function editorCss(): string {
  const boxed = BOXED_FIELDS.map((name) => `[data-testid="${SANITY_HOOKS.field}${name}"]`)
  return `
/* The document title: the design's pixel font, in capitals, cut with "…" after three lines
   (the design's redirect title takes three). */
${TITLE},
${TITLE} * {
  font-family: ${DISPLAY_FAMILY} !important;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
${TITLE} {
  line-height: 1.35 !important;
}
/* The text is in a button when the document has a title field (Sanity opens the field from it),
   so the button is what is cut; otherwise (a redirect) the heading itself is. */
${TITLE} button,
${TITLE}:not(:has(button)) {
  display: -webkit-box !important;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  overflow-wrap: anywhere;
  text-align: left;
  line-height: inherit;
}
/* Sanity trims the heading's leading for IBM Plex Mono, which cuts off the pixel font's tops. */
${TITLE}::before,
${TITLE}::after {
  display: none !important;
}
${TITLE} span {
  display: inline !important;
}

/* A document with a title is edited at the top (components/InlineTitle.tsx): Sanity's own title
   goes, and the text box takes its place and look. In the pixel font and in capitals like the
   title, except while typing, so you see the title as it's written. */
[data-testid="${SANITY_HOOKS.formScroller}"]:has(${INLINE_TITLE}) ${TITLE} {
  display: none !important;
}
[data-testid="${SANITY_HOOKS.formScroller}"]:has(${INLINE_TITLE}) :has(> ${TITLE}) {
  margin-bottom: 0 !important;
}
${INLINE_TITLE} {
  container-type: inline-size;
  margin: 20px 0 52px !important;
}
${INLINE_TITLE} textarea {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  resize: none;
  overflow: hidden;
  border: 0;
  outline: none;
  background: transparent;
  color: ${COLORS.white};
  caret-color: var(--studio-accent);
  font-family: ${DISPLAY_FAMILY};
  font-size: 33px;
  line-height: 1.35;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}
${INLINE_TITLE} textarea:not(:focus) {
  text-transform: uppercase;
}
/* The pixel font has no small letters, so while typing the title is in the Studio's own font. */
${INLINE_TITLE} textarea:focus {
  font-family: ${MONO_FAMILY};
  letter-spacing: 0;
}
${INLINE_TITLE} textarea::placeholder {
  color: ${COLORS.gray4};
}
${INLINE_TITLE} textarea:focus-visible {
  box-shadow: 0 2px 0 var(--studio-accent);
}
@container (max-width: 560px) {
  ${INLINE_TITLE} textarea {
    font-size: 27px;
  }
}
@container (max-width: 420px) {
  ${INLINE_TITLE} textarea {
    font-size: 21px;
  }
}

/* The form starts at the left of its pane instead of centred, and fills the pane instead of
   stopping at Sanity's 640px (REP-240 follow-up: with focus mode, the whole screen). */
[data-testid="${SANITY_HOOKS.formScroller}"] > div {
  margin-left: 0 !important;
  max-width: none !important;
}
/* The same for rich text fields (the body): each paragraph and block fills the field instead of
   stopping at Sanity's container width in the middle of it. */
${BODY_BLOCK} {
  max-width: none !important;
}
/* Inline code (the Code mark) as the site shows it (INLINE_CODE_STYLE in
   components/design-system/content/CodeBlock.tsx): code text on the code block's background,
   with its border. */
[data-testid="${SANITY_HOOKS.bodyEditor}"] [data-mark="code"] {
  padding: 0.1em 0.35em;
  background: ${COLORS.gray1} !important;
  border: 1px solid ${COLORS.gray2};
  color: ${COLORS.gray6} !important;
  mix-blend-mode: normal !important;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}

/* Tabs: plain words, the active one in the accent with a line under it. A tab's own icon goes;
   its validation icon (which has a test id) stays. */
:has(> ${TAB}) {
  gap: 4px 16px !important;
  border-bottom: 1px solid ${COLORS.gray2};
}
${TAB} {
  --card-fg-color: ${COLORS.gray5};
  background: transparent !important;
  box-shadow: none !important;
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  padding-inline: 0 !important;
}
${TAB} > span {
  padding-inline: 0 !important;
}
${TAB}:hover {
  --card-fg-color: ${COLORS.white};
}
${TAB}[aria-selected="true"] {
  --card-fg-color: var(--studio-accent);
  border-bottom-color: var(--studio-accent);
}
${TAB} svg[data-sanity-icon]:not([data-testid]) {
  display: none;
}

/* The slug's Generate button stands out with a white border, as in the design. */
[data-testid="${SANITY_HOOKS.field}slug"] [data-ui="Flex"] > button[data-ui="Button"] {
  box-shadow: inset 0 0 0 1px ${COLORS.white} !important;
}

/* First and last name side by side (NAME_FIELDSET in schemaTypes/shared/fields.ts): the
   fieldset's own title is only for screen readers, and its indent goes. */
${NAME_FIELDSET} > :first-child {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
${NAME_FIELDSET} > [data-ui="Box"] {
  padding-left: 0 !important;
  border-left: 0 !important;
}
@media (max-width: ${PHONE_MAX}) {
  ${NAME_FIELDSET} [data-ui="Grid"] {
    grid-template-columns: minmax(0, 1fr) !important;
  }
}

/* SEO and Migration: a box with its title in the top border, instead of Sanity's indent. */
${boxed.join(',\n')} {
  position: relative;
  border: 1px solid ${COLORS.gray3} !important;
  padding: 20px 16px 16px;
  margin-top: 8px;
}
${boxed.map((field) => `${field} > :first-child`).join(',\n')} {
  position: absolute;
  top: 0;
  left: 10px;
  right: 10px;
  width: auto;
  transform: translateY(-50%);
}
/* Only the title (with its fold arrow) covers the border, not the whole header row. */
${boxed.map((field) => `${field} > :first-child legend`).join(',\n')} {
  padding: 0 6px;
  background: ${COLORS.black};
}
${boxed.map((field) => `${field} > [data-ui="Box"]`).join(',\n')} {
  padding-left: 0 !important;
  border-left: 0 !important;
}

/* "No document selected" next to the last open list, on screens wide enough for panes side by
   side. The list keeps a list's width instead of taking the whole screen. */
@media (min-width: 600px) {
  ${PANE_LAYOUT} > ${LAST_LIST} {
    flex: 0 1 420px !important;
  }
  ${PANE_LAYOUT}:has(> ${LAST_LIST})::after {
    content: 'No document selected';
    flex: 1 1 0%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${COLORS.gray4};
    background: ${COLORS.black};
    border-left: 1px solid ${COLORS.gray2};
  }
}

/* Presentation: the site preview in a frame with a border, on the panel colour. */
[data-testid="${SANITY_HOOKS.presentationRoot}"] [data-ui="Card"]:has(> [data-ui="Flex"] > iframe) {
  padding: 16px;
  background: ${PANEL} !important;
}
[data-testid="${SANITY_HOOKS.presentationRoot}"] iframe {
  border: 1px solid ${COLORS.gray3} !important;
}

/* Warnings in dialogs (for example "1 document refers to …" when deleting): white with black
   text, as the design's "Can't delete yet" box. */
[data-ui="Dialog"] [data-ui="Card"][data-tone="caution"] {
  --card-bg-color: ${COLORS.white};
  --card-fg-color: ${COLORS.black};
  --card-muted-fg-color: ${COLORS.black};
  --card-icon-color: ${COLORS.black};
  --card-border-color: ${COLORS.white};
  background: ${COLORS.white} !important;
  color: ${COLORS.black} !important;
}
[data-ui="Dialog"] [data-ui="Card"][data-tone="caution"] * {
  color: ${COLORS.black} !important;
  font-weight: 700;
}

`
}
