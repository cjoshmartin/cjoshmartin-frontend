/**
 * The Links page's CSS (REP-280). Plain class names, like the top bar's: the page is the design's
 * cards and bracket links, not Sanity UI components. `--studio-accent` is the open workspace's
 * accent, so links and buttons are mint in production and white in staging.
 *
 * Widths follow the plan's "Screen sizes" table: one column under 900px, two from there, and the
 * page stops growing at 1200px.
 */
import {COLORS, DISPLAY_FAMILY, MONO_FAMILY, PANEL} from '../../theme/tokens.ts'

/** Touch targets on phones, from the plan's rules for every phase. */
const TOUCH = '44px'
const ERROR = '#ff7a6b'

export function linksCss(): string {
  return `
.studio-links {
  height: 100%;
  overflow: auto;
  background: ${COLORS.black};
  color: ${COLORS.white};
  font-family: ${MONO_FAMILY};
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
}
.studio-links *, .studio-links *::before, .studio-links *::after { box-sizing: border-box; }
.studio-links__inner { max-width: 1200px; padding: 32px 24px 64px; }

.studio-links__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
}
.studio-links__title {
  margin: 0;
  font-family: ${DISPLAY_FAMILY};
  font-size: 33px;
  font-weight: 400;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.studio-links__header-actions { display: flex; align-items: center; gap: 12px; }
.studio-links__saving { color: ${COLORS.gray5}; }
.studio-links__intro { margin: 12px 0 24px; max-width: 72ch; color: ${COLORS.gray6}; }
.studio-links__note { margin: -12px 0 24px; color: ${COLORS.gray5}; }

/* A save that didn't go through: white with black text, like the Studio's warnings. */
.studio-links__message {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin: 0 0 24px;
  padding: 12px 16px;
  background: ${COLORS.white};
  color: ${COLORS.black};
}
.studio-links__message p { margin: 0; }
.studio-links__message .studio-links__text-button { color: ${COLORS.black}; }

.studio-links__state { margin: 0; color: ${COLORS.gray6}; }
.studio-links__state p { margin: 0 0 12px; }
.studio-links__muted { color: ${COLORS.gray5}; margin: 0; }

.studio-links__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
@media (min-width: 900px) {
  .studio-links__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.studio-links__card {
  position: relative;
  padding: 16px 20px 20px;
  border: 1px solid ${COLORS.gray3};
  background: ${PANEL};
  min-width: 0;
}
.studio-links__card[data-dragging] { border-color: var(--studio-accent); background: ${COLORS.gray1}; }
.studio-links__group-title {
  margin: 0 0 12px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${COLORS.gray5};
  overflow-wrap: anywhere;
}
.studio-links__list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.studio-links__item { display: flex; flex-direction: column; min-width: 0; }

/* A bracket link, as on the site: [ Title ], the accent, and the address muted under it. */
.studio-links__link {
  align-self: flex-start;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: 100%;
  text-decoration: none;
}
.studio-links__link-line {
  display: inline-flex;
  align-items: center;
  color: var(--studio-accent);
  font-weight: 500;
  max-width: 100%;
}
.studio-links__link:hover .studio-links__link-title { text-decoration: underline; }
.studio-links__link-title { overflow-wrap: anywhere; }
/* Flex items drop their edge spaces; the brackets keep theirs, as in "[ Open in production ]". */
.studio-links__bracket { white-space: pre; }
.studio-links__external { margin-left: 6px; flex: none; font-size: 13px; }
.studio-links__url {
  color: ${COLORS.gray4};
  font-size: 12px;
  overflow-wrap: anywhere;
}

/* Buttons: outlined, the accent filled for Done and Save, red for deleting a group. */
.studio-links__button {
  min-height: 32px;
  padding: 4px 12px;
  border: 1px solid ${COLORS.white};
  background: transparent;
  color: ${COLORS.white};
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
.studio-links__button:hover:not(:disabled) { background: ${COLORS.gray2}; }
.studio-links__button--primary {
  border-color: var(--studio-accent);
  background: var(--studio-accent);
  color: ${COLORS.black};
}
.studio-links__button--primary:hover:not(:disabled) { background: var(--studio-accent); filter: brightness(0.9); }
.studio-links__button--danger { border-color: ${ERROR}; background: ${ERROR}; color: ${COLORS.black}; }
.studio-links__button--danger:hover:not(:disabled) { background: ${ERROR}; filter: brightness(0.9); }
.studio-links__text-button,
.studio-links__icon-button {
  min-height: 28px;
  padding: 2px 6px;
  border: 0;
  background: transparent;
  color: var(--studio-accent);
  font: inherit;
  cursor: pointer;
}
.studio-links__text-button:hover:not(:disabled) { text-decoration: underline; }
.studio-links__icon-button { min-width: 28px; font-size: 16px; line-height: 1; color: ${COLORS.gray5}; }
.studio-links__icon-button:hover:not(:disabled) { color: ${ERROR}; }
.studio-links button:disabled { cursor: default; opacity: 0.5; }
.studio-links a:focus-visible,
.studio-links button:focus-visible,
.studio-links input:focus-visible {
  outline: 2px solid var(--studio-accent);
  outline-offset: 2px;
}

/* Edit mode. */
.studio-links__group-header { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; min-width: 0; }
.studio-links__group-header .studio-links__group-title { flex: 1 1 auto; margin: 0; min-width: 0; }
.studio-links__item--editing {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-top: 1px solid ${COLORS.gray2};
  background: ${PANEL};
}
.studio-links__item--editing[data-dragging] { background: ${COLORS.gray1}; outline: 1px solid var(--studio-accent); }
.studio-links__item-text { display: flex; flex-direction: column; flex: 1 1 auto; min-width: 0; }
.studio-links__item-title { overflow-wrap: anywhere; }
/* While editing, a long address is cut with "…": the Edit form shows it whole. */
.studio-links__item--editing .studio-links__url {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.studio-links__handle {
  flex: none;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: ${COLORS.gray5};
  font: inherit;
  font-weight: 700;
  letter-spacing: -0.1em;
  cursor: grab;
  touch-action: none;
}
.studio-links__handle:hover { color: ${COLORS.white}; }
.studio-links__handle[aria-disabled] { cursor: default; opacity: 0.5; }
.studio-links__add-link { margin-top: 12px; padding-left: 0; }
.studio-links__add-group {
  min-height: 120px;
  border: 1px dashed ${COLORS.gray4};
  background: transparent;
  color: var(--studio-accent);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
.studio-links__add-group:hover:not(:disabled) { border-color: var(--studio-accent); }

.studio-links__form,
.studio-links__confirm {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 8px 0 4px;
  padding: 12px;
  border: 1px solid ${COLORS.gray3};
  background: ${COLORS.black};
}
.studio-links__confirm { border-color: ${ERROR}; }
.studio-links__confirm p { margin: 0; }
.studio-links__rename { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0; }
.studio-links__rename .studio-links__input { flex: 1 1 160px; }
.studio-links__rename .studio-links__error { flex-basis: 100%; }
.studio-links__field { display: flex; flex-direction: column; gap: 4px; }
.studio-links__label { font-weight: 500; }
.studio-links__input {
  width: 100%;
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid ${COLORS.gray3};
  background: ${COLORS.black};
  color: ${COLORS.white};
  font: inherit;
}
.studio-links__input[aria-invalid] { border-color: ${ERROR}; }
.studio-links__error { margin: 0; color: ${ERROR}; }
.studio-links__checkbox { display: flex; align-items: center; gap: 8px; cursor: pointer; }
/* Sanity resets every input to appearance: none, which leaves a checkbox invisible. */
.studio-links__checkbox input {
  appearance: auto;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--studio-accent);
}
.studio-links__form-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }

.studio-links__visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* Phones: full-width text, and every control at least 44px for a finger. */
@media (max-width: 599px) {
  .studio-links__inner { padding: 20px 12px 48px; }
  .studio-links__title { font-size: 27px; }
  .studio-links__card { padding: 12px 14px 16px; }
  .studio-links__link, .studio-links__checkbox { min-height: ${TOUCH}; }
  .studio-links__button,
  .studio-links__text-button,
  .studio-links__icon-button,
  .studio-links__handle,
  .studio-links__input { min-height: ${TOUCH}; }
  .studio-links__icon-button, .studio-links__handle { min-width: ${TOUCH}; }
  .studio-links__checkbox input { width: 20px; height: 20px; }
}
`
}
