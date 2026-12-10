# Pixel icons

The icon set of cjoshmartin.com. Each icon is a [Tabler](https://tabler.io/icons) **outline** icon, redrawn by hand as 1px pixels at four grid sizes. The icons sit inline next to text, size themselves to the text, and use the text color. The component is `PixelIcon`; usage notes are in [`components/icons/PixelIcon.prompt.md`](components/icons/PixelIcon.prompt.md). The whole set is on `/design-system#icons`.

The set came from the Claude Design handoff "Tabler Icon ASCII Library" (style "9d, dithered box"). The handoff's `<px-icon>` web component is ported to React here; the icon data and the rendering rules are the same.

## Add an icon from Tabler

Do this when someone asks for an icon by name ("add the brand-rust icon") or by link (`https://tabler.io/icons/icon/brand-rust`).

1. **Find the name.** Use the Tabler name verbatim: the last part of the tabler.io link. If `components/design-system/icons/pixel/<name>.ts` exists, the icon is already in the set.
2. **Trace it.** Run `npm run icons:tabler -- <name or link>`. It downloads the Tabler outline SVG, traces it at 11, 9, 7 and 5 pixels, and prints the traces and a starting file. Add `--frame` to keep a small icon (a dot, a minus) small instead of stretching it to the grid. Add `--file icon.svg` to trace a local SVG.
3. **Draw the masters by hand** in `components/design-system/icons/pixel/<name>.ts`, starting from the trace. The trace is only a reference: every pixel in it is solid, and the small sizes are usually mush. Follow [the style](#the-style) below. Draw 11 first, then 9, 7 and 5, simplifying at each step.
4. **Register it** in `components/design-system/icons/registry.ts`: import it, and add it to `ICONS` at the end of its group. Pick the group: `Interface`, `Social`, `Tech` or `Tech logos`. For a new group, add it to `PIXEL_ICON_GROUPS` in `pixelGrid.ts`.
5. **Check it.** Run `npm run icons:check -- <name>`. It checks the data and prints each master as it renders, with the dither applied (`░░` marks a dithered pixel the dither drops). Look for three problems:
   - dithered edges that vanish: try `phase: 1` on that master;
   - solid strokes that touch a dithered pixel (the check lists them; joins like pins on a body are fine);
   - strokes that merge: keep one empty pixel between separate strokes.
6. **Look at it** on `/design-system#icons` (`npm run dev -- -p <port>`, then open `/design-system#icons`). Click the icon to see its masters on a grid, and check it beside text from 12 to 48px in the Type scale block.
7. **Run the checks**: `npm test` (it validates every icon and fails on an unregistered file), `npm run lint`, `npm run typecheck`.

Then use it: `<PixelIcon name="brand-rust" />`. A name that isn't registered is a type error.

## The style

1. **Source:** a Tabler outline icon, stroke 1. Keep its composition, but simplify freely. The line is always 1px.
2. **Four hand-drawn masters:** square grids of **5×5, 7×7, 9×9 and 11×11** pixels. Don't scale one drawing to make the others; draw each so it reads at its size.
3. **Solid and dithered:**
   - The **main symbol** (the arrow, the check, the letters, the play triangle) is **solid** (`a`).
   - The **container or background shape** (a box, circle, shield, tray or envelope outline) is **dithered** (`b`). A dithered pixel is drawn only where `(row + col) % 2 === phase`.
   - `phase` is `0` by default. Set `phase: 1` on a master when phase 0 drops pixels that matter: a shape's tip, the pixels where pins meet a body, or anything that touches the solid symbol.
   - An icon with no container is fully solid (arrow-right, x, code, terminal, database).
   - If the dither would make the whole icon unreadable, draw it solid. `server` is the precedent: its two stacked boxes are the main symbol, not a container.
4. **Corners:**
   - Solid rounded shapes drop the corner pixel at 7, 9 and 11, and keep it at 5.
   - Dithered containers have square corners; the dither decides which corner pixels survive.
5. **Spacing:** keep at least one empty pixel between separate strokes, so they don't merge at 1×.
6. **Detailed logos** may skip masters that can't read. Leave a skipped master out; the icon then uses the nearest drawn master. Always draw **9 and 11**. Draw 7 if you can, because 20px text uses it. Draw 5 if you want; only text below 10px uses it.
7. **No characters:** these are pixels, not ASCII. Pixel letters are fine when the source icon has letters (JS, TS, API, the "in" of LinkedIn).

## Data format

One file per icon, `components/design-system/icons/pixel/<name>.ts`, named after the Tabler icon. The export is the name in camelCase:

```ts
import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler external-link: https://tabler.io/icons/icon/external-link
 */
export const externalLink = definePixelIcon({
  name: 'external-link',
  group: 'Interface',
  masters: {
    5: { rows: [/* 5 strings of 5 characters */] },
    7: { rows: [/* 7 × 7 */] },
    9: { phase: 1, rows: [/* 9 × 9, with the other dither phase */] },
    11: {
      rows: [
        '......aaaaa', // solid arrow head
        '.........aa',
        'bbbbb...a.a', // dithered box, open at the top right
        'b......a..a', // solid diagonal shaft
        'b.....a...a',
        'b....a.....',
        'b.......b..',
        'b.......b..',
        'b.......b..',
        'b.......b..',
        'bbbbbbbbb..',
      ],
    },
  },
})
```

- `a` is a solid pixel, `b` a dithered pixel, `.` empty.
- Rows run top to bottom, columns left to right. A master has exactly `n` rows of exactly `n` characters.
- Write one row per line, so the drawing shows in the source.

## Sizing and rendering

All in `components/design-system/icons/pixelGrid.ts`; keep these rules when you change it.

- **Target:** the cap height of the text, `fontSize × 0.72`.
- **bestFit:** over the masters the icon has and whole-number scales 1 to 8, pick the lowest `|n × s − target| + (s − 1) × 1.5`. The penalty makes a bigger master win over an upscaled smaller one.
- **On the type scale** (an icon with all four masters): 12px 9×1 · 14, 16 and 18px 11×1 · 20px 7×2 · 24px 9×2 · 28 and 32px 11×2 · 48px 11×3.
- **Output:** an SVG `n × s` px square, `viewBox="0 0 n n"`, `shape-rendering="crispEdges"`, filled with `currentColor`. Each horizontal run of pixels is one box of a single `<path>`.
- **Placement:** inline-block on the text baseline.
- **Server and client:** with `size` (or both `master` and `scale`) the icon renders on the server and ships no JS. Without `size`, `FittedPixelIcon` (a small client component) reads the inherited font size in the browser; until then the server HTML shows the biggest master at `0.72em`. A server component sends the client only that icon's masters.
- **Accessibility:** decorative (`aria-hidden`) by default. With `label`, it is `role="img"` with that `aria-label`. (The handoff named every icon after itself; most icons here sit beside a text label, so they stay silent unless they carry meaning alone.)

## Known rough spots

From the handoff, worth redrawing:

- `brand-aws` is the smile only, with no lettering.
- `brand-react`, `brand-python` and `brand-figma` read as crude.
- `api`, `brand-react`, `brand-python` and `brand-figma` have only the 9 and 11 masters.

## Files

| Path | What it is |
| -- | -- |
| `components/design-system/icons/PixelIcon.tsx` | The component. Server-compatible. |
| `components/design-system/icons/FittedPixelIcon.tsx` | Its client half: measures the inherited font size. |
| `components/design-system/icons/PixelIconSvg.tsx` | Draws one master as an SVG. |
| `components/design-system/icons/pixelGrid.ts` | The engine: data types, groups, bestFit, dither, validation. |
| `components/design-system/icons/registry.ts` | Every icon by name, `PixelIconName`, the groups. |
| `components/design-system/icons/pixel/<name>.ts` | One icon's masters. |
| `scripts/pixel-icons/tabler.mjs` | `npm run icons:tabler`: trace a Tabler icon. |
| `scripts/pixel-icons/check.mjs` | `npm run icons:check`: check and preview icons. |
| `scripts/pixel-icons/trace.mjs` | The SVG tracer the two scripts share. |
| `app/design-system/sections/IconsDemo.tsx` | The Icons section of `/design-system`. |
| `test/pixelIcons.test.ts` | Tests: data, fitting, rendering, the tracer. |
