/**
 * The top bar's and staging bar's CSS (REP-240, phase 3). Plain class names, so the parts that
 * aren't Sanity UI components (the workspace button, tool tabs, search box) get the design's look.
 * `--studio-accent` is the open workspace's accent (StudioLayout sets it).
 */
import {COLORS, MONO_FAMILY} from '../../theme/tokens.ts'

/** Touch targets on phones, from the plan's rules for every phase. */
const TOUCH = '44px'

export function navbarCss(): string {
  return `
.studio-topbar-layer { position: relative; min-height: auto; }
.studio-topbar-layer[data-search-open] { position: sticky; top: 0; }

.studio-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 56px;
  padding: 8px 12px;
  background: ${COLORS.black};
  border-bottom: 1px solid ${COLORS.gray2};
  font-family: ${MONO_FAMILY};
  box-sizing: border-box;
  min-width: 0;
}
.studio-topbar__start,
.studio-topbar__end {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.studio-topbar__start { flex: 0 1 auto; }
.studio-topbar__end { flex: 1 1 auto; justify-content: flex-end; }

/* Workspace button: icon, name and subtitle in a bordered box. */
.studio-workspace-button {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 4px 10px;
  border: 1px solid ${COLORS.gray3};
  background: transparent;
  color: ${COLORS.white};
  font: inherit;
  text-align: left;
  cursor: pointer;
  min-width: 0;
}
.studio-workspace-button:hover { border-color: ${COLORS.gray4}; }
.studio-workspace-button:focus-visible,
.studio-tools [data-ui="Button"]:focus-visible,
.studio-search__box:focus-visible,
.studio-avatar-button:focus-visible,
.studio-create__item:focus-visible,
.studio-staging-bar__link:focus-visible {
  outline: 2px solid var(--studio-accent);
  outline-offset: 2px;
}
.studio-workspace-button__icon { display: flex; font-size: 17px; }
.studio-workspace-button__name {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  min-width: 0;
}
.studio-workspace-button__name strong { font-size: 13px; font-weight: 600; }
.studio-workspace-button__name span {
  font-size: 12px;
  color: ${COLORS.gray5};
  white-space: nowrap;
}
.studio-workspace-button__chevron { font-size: 13px; color: ${COLORS.gray5}; }

/* "+ Create": filled with the accent, outlined in white while its menu is open. */
.studio-create-button { min-height: 40px; }
.studio-create-button[data-selected] {
  background: var(--studio-accent) !important;
  outline: 2px solid ${COLORS.white};
  outline-offset: 1px;
}
.studio-create-button[data-selected] * { color: ${COLORS.black} !important; }
.studio-create-popover { width: 340px; max-width: 100%; }

/* "+ Create" on phones: the dialog fills the screen. */
.studio-create-dialog--fullscreen[data-ui="Dialog"] { padding: 0 !important; }
.studio-create-dialog--fullscreen [data-ui="DialogCard"] {
  width: 100% !important;
  max-width: none !important;
  height: 100% !important;
  border: 0 !important;
}
.studio-create-dialog--fullscreen [data-ui="DialogCard"] > [data-ui="Card"] {
  height: 100% !important;
  max-height: none !important;
}

/* Tools: Sanity's tool menu as text tabs, the open one filled with the accent. */
.studio-tools [data-ui="Button"] { min-height: 36px; }
.studio-tools [data-ui="Button"][data-selected] {
  background: var(--studio-accent) !important;
  box-shadow: none !important;
}
/* Sanity's inset focus ring hides on a filled tab; the outline above shows on every tab. */
.studio-tools [data-ui="Button"]:focus-visible { box-shadow: none !important; }
.studio-tools [data-ui="Button"][data-selected],
.studio-tools [data-ui="Button"][data-selected] * {
  color: ${COLORS.black} !important;
  font-weight: 600;
}
.studio-tools[data-vertical] [data-ui="Button"] { min-height: ${TOUCH}; justify-content: flex-start; }
.studio-tools[data-vertical] [data-ui="Button"]:focus-visible { outline-offset: -2px; }
.studio-tools { display: flex; align-items: center; gap: 4px; margin-left: 8px; }
.studio-tools[data-vertical] { flex-direction: column; align-items: stretch; margin: 0; }

/* Search: a wide box with the shortcut on the right. It stops growing at 480px. */
.studio-search { display: flex; flex: 0 1 auto; min-width: 0; }
.studio-search[data-box] { flex: 1 1 auto; max-width: 480px; }
.studio-search__box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-width: 160px;
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid ${COLORS.gray3};
  background: transparent;
  color: ${COLORS.gray5};
  font: inherit;
  font-size: 14px;
  cursor: text;
}
.studio-search__box:hover { border-color: ${COLORS.gray4}; }
.studio-search__shortcut {
  font: inherit;
  font-size: 12px;
  color: ${COLORS.gray5};
}

/*
 * Sanity's search panel, moved under the search box from 900px. It has no hook of its own, so
 * this matches its styled-components id (Sanity is pinned). If an upgrade renames it, the panel
 * goes back to Sanity's centered spot and keeps working. The SearchBox sets the two variables.
 */
@media (min-width: 900px) {
  [class*="sc-vb8t0f-1"] {
    left: auto !important;
    right: var(--studio-search-right, 12px) !important;
    top: var(--studio-search-top, 62px) !important;
    transform: none !important;
    width: min(calc(100vw - 24px), 560px) !important;
    max-height: min(calc(100vh - var(--studio-search-top, 62px) - 12px), 640px) !important;
    border: 1px solid ${COLORS.gray3};
    border-radius: 0 !important;
  }
}

/* Avatar: a square. */
.studio-avatar-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.studio-avatar-button [data-ui="Avatar"] {
  width: 32px !important;
  height: 32px !important;
  border-radius: 0 !important;
  background: ${COLORS.gray2} !important;
  box-shadow: none !important;
}
.studio-avatar-button [data-ui="Avatar"] svg,
.studio-avatar-button [data-ui="Avatar"] img { border-radius: 0 !important; }
.studio-avatar-button [data-ui="Avatar"] svg ellipse,
.studio-avatar-button [data-ui="Avatar"] svg circle { display: none; }

/* A short label on the right of a menu entry: "current", "only option". */
.studio-menu-badge { font-size: 12px; color: inherit; opacity: 0.8; }

/* The create menu. */
.studio-create { width: 100%; }
.studio-create__list { display: flex; flex-direction: column; padding: 0 4px; }
.studio-create__item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 36px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  color: ${COLORS.white};
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
}
.studio-create__item:hover:not(:disabled),
.studio-create__item:focus-visible {
  background: var(--studio-accent);
  color: ${COLORS.black};
}
.studio-create__item:disabled { color: ${COLORS.gray4}; cursor: not-allowed; }
.studio-create__icon { flex: none; font-size: 13px; }
.studio-create__title { flex: 1 1 auto; }
.studio-create__label { font-size: 12px; opacity: 0.8; }
.studio-create__footnote { border-top: 1px solid ${COLORS.gray2}; }
@media (max-width: 599px) {
  .studio-create { width: 100%; }
  .studio-create__item { min-height: ${TOUCH}; font-size: 16px; }
  .studio-create input { font-size: 16px !important; }
}

/* The drawer: full height on the left. */
.studio-drawer[data-ui="Dialog"] { padding: 0 !important; justify-content: flex-start !important; }
.studio-drawer [data-ui="DialogCard"] {
  width: min(320px, calc(100vw - 48px)) !important;
  max-width: none !important;
  height: 100% !important;
  margin: 0 !important;
  border: 0 !important;
  border-right: 1px solid ${COLORS.gray2} !important;
}
.studio-drawer [data-ui="DialogCard"] > [data-ui="Card"] {
  height: 100% !important;
  max-height: none !important;
}
.studio-drawer__title { text-transform: uppercase; letter-spacing: 0.08em; }

/* Staging bar: white, under the top bar, never covering the panes. */
.studio-staging-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 8px 16px;
  background: ${COLORS.white};
  color: ${COLORS.black};
  font-family: ${MONO_FAMILY};
  font-size: 13px;
  line-height: 1.4;
}
.studio-staging-bar__text { margin: 0; min-width: 0; }
.studio-staging-bar__text strong { font-weight: 700; }
.studio-staging-bar__link {
  flex: none;
  color: ${COLORS.teal};
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}
.studio-staging-bar__link:hover { text-decoration: underline; }
@media (max-width: 599px) {
  .studio-topbar { gap: 4px; padding: 6px 8px; }
  .studio-topbar__start, .studio-topbar__end { gap: 4px; }
  .studio-staging-bar { padding: 6px 12px; font-size: 12px; }
  .studio-staging-bar__text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
`
}
