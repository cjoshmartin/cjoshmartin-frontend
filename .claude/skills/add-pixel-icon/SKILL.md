---
name: add-pixel-icon
description: Add an icon to the cjoshmartin.com pixel icon set (PixelIcon) from Tabler. Use when asked to add, draw or create an icon, when given a Tabler icon name (brand-rust, calendar, …) or a tabler.io/icons link, or when code needs an icon the set doesn't have yet.
---

# Add a pixel icon

The full guide, with the style rules, is `docs/design-system/pixel-icons.md`. Read it first. In short:

1. Get the Tabler name: verbatim, or the last part of a `https://tabler.io/icons/icon/<name>` link. Stop if `components/design-system/icons/pixel/<name>.ts` already exists.
2. Run `npm run icons:tabler -- <name>`. It prints the Tabler outline icon traced at 11, 9, 7 and 5 pixels and a starting file. The trace is a reference only.
3. Draw `components/design-system/icons/pixel/<name>.ts` by hand from the trace, following "The style" in the guide: main symbol solid (`a`), container dithered (`b`), 1px lines, one empty pixel between strokes, rounded solid corners drop the corner pixel at 7, 9 and 11. Always draw 9 and 11; draw 7 and 5 when they can read. Draw 11 first and simplify downward; don't scale one drawing.
4. Register it in `components/design-system/icons/registry.ts`: the import, and an entry in `ICONS` at the end of its group (`Interface`, `Social`, `Tech`, `Tech logos`).
5. Run `npm run icons:check -- <name>` and fix vanishing dithered edges (`phase: 1`), unintended solid/dither contact, and merged strokes. Show the user the printed preview.
6. Run `npm test`, `npm run lint` and `npm run typecheck`. Optionally look at it on `/design-system#icons` with a dev server on a free port (not 3000).

Use it with `<PixelIcon name="<name>" />` from `@/components/design-system/icons/PixelIcon`.
