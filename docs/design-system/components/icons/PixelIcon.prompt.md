PixelIcon: a Tabler outline icon redrawn as 1px bitmaps. Use it for every icon next to text: links, buttons, tags, labels, headings.

```tsx
import { PixelIcon } from '@/components/design-system/icons/PixelIcon'

<a href="https://github.com/cjoshmartin">GitHub <PixelIcon name="external-link" /></a>
<PixelIcon name="arrow-right" size={14} />
<button><PixelIcon name="x" label="Close" /></button>
```

- Fits itself to its text: it draws the master (5, 7, 9 or 11 px) and whole-number scale closest to the cap height, sits on the baseline and uses `currentColor`. Set the color on the text, not the icon.
- Works in server and client components. Pass `size` (the font size in px) when you know it: the icon then renders on the server with no client JS. Without `size` a small client component measures the inherited font size after hydration.
- Decorative by default (`aria-hidden`). An icon-only link or button needs `label`.
- In a flex row, align items on the baseline (`alignItems: 'baseline'`) so the icon sits on the text's baseline. Inside `Button`, wrap the label and icon in one `<span>`.
- `master` and `scale` force a size; `grid` draws the debug grid (`/design-system` uses it to inspect masters).
- Names are Tabler names verbatim (`brand-github`, `circle-check`); a name that isn't in the set is a type error. The set and its groups are in `components/design-system/icons/registry.ts` and on `/design-system#icons`.
- To add an icon, follow `docs/design-system/pixel-icons.md` (`npm run icons:tabler -- <name>`, draw the masters, `npm run icons:check -- <name>`).
