# cjoshmartin.com design system

The look of [cjoshmartin.com](https://cjoshmartin.com), Josh Martin's developer portfolio and blog, written down and tidied up. Built for Linear ticket REP-241 in Claude Design, ported to TSX in this repo by REP-273, and used by REP-240 (Studio redesign), REP-242 (apply in code) and REP-244 (cover images).

Sources: GitHub `cjoshmartin/cjoshmartin-frontend` (Next.js + Sanity, Tailwind v4 + shadcn/ui), every page in `app/` and every component in `app/components`; the live site for copy; the IBM type scale; component.gallery for component names.

## Start here

- **`/design-system`** on the site (hidden: not linked, not indexed): everything on one page, foundations, the token map and a live demo of every component, with content from Sanity.
- **`AGENTS.md`**: read first if you are an agent. File map, which component for what, rules, gotchas, how to change the system.
- **`components.json`**: every component with its props.
- **`token-map.md`**: every token and the `app/globals.css` variable or hardcoded value it replaces.

The export's UI kit (seven page recreations) and its HTML preview cards weren't brought over; `/design-system` replaces the cards.

## Index

Code lives in `components/design-system/`; these docs in `docs/design-system/`.

- `tokens.css`: every token (on `:root`) and the base element styles; `app/globals.css` imports it, so it applies site-wide
- `fonts.ts`, `fonts/`: Silkscreen (OFL) through `next/font/local`; IBM Plex Mono comes from `app/layout.tsx`
- `<group>/<Name>.tsx`: React components, each with a `.prompt.md` in `docs/design-system/components/<group>/`
  - `navigation/`: BracketLink, SiteHeader, SiteFooter, BackLink, TableOfContents
  - `actions/`: Button
  - `feedback/`: Banner, Spinner, ProgressBar
  - `filters/`: Tag, TagFilter, ClearFiltersButton
  - `cards/`: PostCard, ProjectCard, ProjectTile, RecommendedPostCard, ServiceItem
  - `content/`: WrapText and MediaWrap (Pretext), Sources, Cite and LinkList, PageTitle, PostMeta, RichText, CodeBlock, AuthorBio, ProfileIntro, Typewriter
  - `media/`: SiteImage (use for every image; follows `IMAGE_STYLE`), DitheredImage (Floyd–Steinberg, mint on black), ModelViewer (STL in a CRT terminal, with the installed `three`)
  - `icons/`: PixelIcon (Tabler outline icons redrawn as 1px bitmaps; one file per icon in `icons/pixel/`)
  - `testimonial/`: Testimonial
  - `ascii/`: AsciiFluid (wraps the site's own WebGL engine, `components/ui/ascii-fluid.tsx`), AsciiPortrait
- `tokenMap.ts`: the token map as data, for the page
- `app/design-system/`: the `/design-system` page and its demos
- `docs/design-system/AGENTS.md`, `components.json`: agent guide and component manifest
- `docs/design-system/pixel-icons.md`: the icon style, and how to add a Tabler icon (`npm run icons:tabler`, `npm run icons:check`)

## Content fundamentals

- First person, plain and a little playful: "Who Am I?", "What People Have To Say,", "Want the Full Story?", "Read Enough? Ready to Start a Project!". Footer: "~~Hand~~made by a clanker and @cjoshmartin".
- Title Case headings, often `text-transform: capitalize`.
- Links are written `[Blog]` or `[ contact@cjoshmartin.com ]`. Attributions use `//`: "Andy Fate // Partner @ NextMe // Client".
- Labels are literal: "Medium: Mobile", "Technologies: React Native, SWR", "read in 3 minutes", "Read More...", "View Project Website".
- Viewer hints are italic and parenthesized: "(click and drag to see around the model)".
- Copy is kept as written on the site, typos included ("Developement", "publically"); fixing them is a content task.
- No emoji.

## Visual foundations

- **Page:** pure black, white text, IBM Plex Mono at 14px / 1.5 for everything. Dark only.
- **Accent:** one mint, #85ffa7, used as a fill with black text (active nav, hovers, section blocks, buttons) and as ASCII ink.
- **Light surfaces:** content sections are solid mint or white blocks with black text (`data-surface="mint" | "paper"`); home sections alternate them. Client projects are mint, personal projects white. Links inside are teal #006666.
- **Links:** #32fc7a on black, visited #64b375. Not underlined (Tailwind preflight); bracket text marks them.
- **Neutrals:** 7 grays. The grays in `app/ascii/page.tsx` are pixel colors in ASCII art, not UI colors.
- **No red, no blue.** The unlisted banner is white with black text.
- **Type:** headings h1–h3 in Silkscreen (`--font-display`, bitmap, all caps; h1/h2 bold, h3 regular); everything else IBM Plex Mono. IBM type scale. h1 28, h2 20, h3 16, h4 14, h5/h6 12, display 32. Headings bold; blog list titles 500.
- **Shape:** square everywhere (`--radius: 0`); photos only are rounded 1rem. No shadows.
- **Borders:** rare. 2px white frame on project tiles; 4px/6px black frame on ASCII portraits; 1px gray on outline buttons; 1px gray branch lines in the post outline.
- **Backgrounds:** the WebGL ASCII fluid, mint glyphs on black, fixed behind every page (12px cells, slow swirl) and in the sticky header (8px, pointer only). Detail pages sit on black at 85% so it shows through. Hero images fade to transparent at the bottom (mask).
- **Imagery:** every image goes through `SiteImage` and follows one switch, `IMAGE_STYLE` in `components/design-system/media/imageStyle.ts`. It's set to `"dither"`: images render as the house dither (Floyd–Steinberg 1px, mint on black, stepped-fade reveal on hover). Set it to `"photo"` to revert everything to plain full-colour images, `object-fit: cover`. One image can opt out with `treatment="photo"`.
- **Motion:** quick and plain. Pages fade up 20px over 300ms; nav hover 150ms with scale 1.1; cards scale 1.01; tags 1.1; back link 1.05; dithered images reveal the photo with a stepped fade (6 steps, 0.6s); typewriter text; pixel-ring spinner. Reduced motion is honored.
- **Wrapping:** titles are balanced and intros clamped with `WrapText`, which measures lines with [Pretext](https://github.com/chenglou/pretext) before paint (even lines, no lone last word, "…" at the clamp).
- **Media in posts:** left, right or full width (`MediaWrap`). Left/right float the media at 42% (landscape at most 400px tall, portrait 300px wide) and Pretext flows each line around it; full spans the column (landscape images at most 550px tall, like videos; portrait media 300px wide). On desktop, landscape left/right media whose text can't fill half its height shows full width instead; on phones, portrait left/right media shows full width above its text.
- **Post outline:** the "On this page" column beside a blog post (`TableOfContents`) is drawn as a file tree, like `tree` in a terminal: "On this page" is the root and 1px `--gray-4` lines branch (├, └) to each heading, sub-headings one step in. Hover or focus fills a heading mint with black text and lights its branch. On blog posts it's collapsible: sub-headings start hidden behind a 9px [+] box on the trunk (the pixel plus and minus), like a classic tree view. It follows the reader: the heading being read is filled mint, the sections above it turn mint, and those sections open as the reader scrolls into them and close after. It sticks below the header and scrolls inside its column when it's taller than the screen.
- **Carousels in posts:** the Studio's Carousel block (blog post and project bodies) is `ImageCarousel`: 2 or more images and videos side by side (up to 3 from a 900px column, 2 from 600px, 1 on phones), moved with pixel-chevron arrows, swipes or arrow keys, never on their own. Videos play muted and looping while in view. Clicking an image or video opens it enlarged.
- **Card titles:** underlined 0.1rem thick, 0.2rem offset. Black on mint cards, mint on white or gray cards.
- **Hover:** fill with mint and switch to black text, or scale up slightly. No opacity tricks except button fills (80–90%).
- **Layout:** centered 1200px column, one breakpoint at 1200px; below it rows stack. Sticky black header.

## Iconography

Pixel icons (`PixelIcon`): [Tabler](https://tabler.io/icons) outline icons redrawn by hand as 1px bitmaps at 5, 7, 9 and 11 pixels. An icon draws the master and whole-number scale closest to the cap height of its text, sits on the baseline and takes the text color. The main symbol is solid; a container (box, circle, envelope) is dithered, a 1px checkerboard that echoes the dithered images. Square, no anti-aliasing, no fills. The set (36 icons: interface, social, tech, tech logos) is on `/design-system#icons`; the style rules and how to add an icon are in `pixel-icons.md`.

Font Awesome 6 Free, solid, through the site's `@fortawesome/react-fontawesome`, is still used for two icons: `fa-circle-xmark` (Clear Filters) and `fa-arrow-up-right-from-square` (external project links on ProjectCard and ProjectTile, and source links in Sources). Brackets `[ ]`, `//`, `<<<` and `*` are the typographic ornaments. No logo; the name is set in type. No emoji.

## Decisions taken for REP-241

- Light surfaces formalized; link #32fc7a; visited dimmer mint; teal links on light; square except photos; 7 grays; no red; shadcn token names kept.
- Type: IBM type scale instead of browser em sizes. Close to today: h1 stays 28, h2 21 → 20, h3 16.4 → 16, h5/h6 → 12.
- Code blocks use a phosphor theme (`--code-*`): mint keywords, plus soft cyan, amber, blue and lilac that share mint's lightness and softness (oklch L 0.86, C 0.12). The only non-brand hues in the system, and only inside code.

## Decisions taken for REP-273

- Native Next.js page at `/design-system`, standalone (no site nav or footer), noindex, out of the sitemap and disallowed in robots.txt.
- Tokens scoped to the page (`[data-design-system]`); `app/globals.css` is unchanged until REP-242. (REP-242 has since made them global.)
- Demos show the newest matching published document in Sanity, of any audience, listed or not; with none, a one-line note. Components with no Sanity content (PageTitle, Typewriter, Sources, LinkList, buttons, feedback) show sample text.
- `RichText` takes Sanity Portable Text instead of the export's block list.
- Images load through `/_next/image` so the canvas dither works from any origin. Storing dithered images in Sanity is REP-274.

## Decisions taken for REP-242

- The tokens are global: `tokens.css` declares them on `:root` with the element defaults in `@layer base`, `app/globals.css` imports it and keeps no palette, radius or heading sizes of its own, and the old aliases (`--primary-color` and the rest) are gone. `DesignSystemRoot` is gone too.
- Every page uses these components; the `app/components` pieces they replaced are deleted.
- Every image on the site follows `IMAGE_STYLE` (heroes, cards, tiles, the intro photo, service images, testimonials), so with `"dither"` they show dithered. Set it to `"photo"` to go back to plain photos everywhere. Images inside post and project bodies are always photos, full width as well as left and right, so screenshots stay readable.
- Testimonial cards show the dithered photo, not the ASCII portrait. The ASCII-art API route still answers but the site no longer calls it, and the Studio's testimonial preview still draws the ASCII card.
- Bullet and numbered lists in a RichText body show their bullets and numbers (disc, circle, square and 1., a., i. by nesting level) in a 3ch hanging indent. Tailwind's base styles had removed them, so lists looked like plain lines. Beside a left image or video, a list gets its own layout box (`display: flow-root`), so its bullets sit beside the media, not over it.
- In post and project bodies, every image and video renders with MediaWrap, laid out by its Layout setting in Sanity (Full width, Left or Right): left and right ones wrap the paragraphs, bullet and numbered lists, and code blocks after them; a heading or another block ends the wrap. Beside the media, a code block wraps its long lines; it moves below the media, full width, only when the space beside it is narrower than 30 characters. On phones (a column under 600px) every left or right image and video shows full width above its text, and code below it scrolls as it does elsewhere. Video blocks gained a Layout and a Caption field for this (existing videos have no layout and show full width), and image captions, which the site never showed, now show under the image. The `2026-12-19-media-wrap-layouts` migration then moved every Full-width or unset image and video in post and project bodies to the side, alternating Left, Right, Left… down each body, and new image and video blocks start as Left.
- Links in components go through `navigation/SiteLink.tsx`: `next/link` for paths on the site, a plain `<a>` for everything else.

## Decisions taken for the pixel icons

- The handoff's `<px-icon>` web component is ported to a React component, `PixelIcon`, with the same data and sizing rules. It works in server components: with `size` it renders on the server with no JS; without, a small client component measures the inherited font size.
- One file per icon (`components/design-system/icons/pixel/<tabler-name>.ts`), rows one per line so the drawing shows in the source.
- Icons are decorative unless given a `label`; the handoff named every icon after itself.
- Mint, grays and rules come from the tokens, not the handoff's own values (#8cf5a8, #333).
- ClearFiltersButton, ProjectCard, ProjectTile and Sources keep their Font Awesome icons for now.

## Caveats

- `RichText` wraps left and right images with `MediaWrap`'s CSS float (`children`), not Pretext, because the paragraphs beside them carry links and marks. Sources and link lists aren't Portable Text blocks yet.
- `ModelViewer` loads STL files straight from the Sanity CDN, so it only works on origins in the Sanity project's CORS list.
- Disqus comments and the HubSpot form are placeholders.
- Components use inline styles and can't do media queries; they wrap with flexbox instead of switching at exactly 1200px.
