# AGENTS.md: working with the cjoshmartin.com design system

Read this first. It tells you where things are, which piece to use for what, and the rules that keep the look consistent. Details live in `readme.md` (why things look the way they do), `token-map.md` (every token and what it replaces in the site's code) and each component's `.prompt.md` in `components/`.

The design system came from Claude Design (Linear REP-241) as plain `.jsx` files. REP-273 ported every component to TSX in this repo and added the `/design-system` page, which shows all of it. REP-242 applies it to the rest of the site.

## What this is

The design system for [cjoshmartin.com](https://cjoshmartin.com): a dark-only, terminal-style developer portfolio and blog. Black page, white text, one mint accent (#85ffa7), IBM Plex Mono for text, Silkscreen for h1–h3, bracket links like `[Blog]`, ASCII art and dithered images. Tickets: REP-241 (this system), REP-273 (the TSX ports and `/design-system`), REP-242 (apply it in code), REP-274 (store dithered images in Sanity), REP-240 (Studio), REP-244 (cover images).

## Files

| Path | What it is |
| -- | -- |
| `components/design-system/tokens.css` | Every token as a CSS custom property, scoped to `[data-design-system]`, plus the base element styles (headings, links, light surfaces, reduced motion) inside that scope. |
| `components/design-system/DesignSystemRoot.tsx` | The wrapper that applies the tokens: `<div data-design-system>` with the Silkscreen font variable. Every component must sit inside it until REP-242 moves the tokens to `app/globals.css`. |
| `components/design-system/fonts.ts`, `fonts/` | Silkscreen (OFL) through `next/font/local`. IBM Plex Mono comes from `app/layout.tsx` (`--font-ibm-plex-mono`). |
| `components/design-system/<group>/<Name>.tsx` | The components. Named exports, a `<Name>Props` interface with JSDoc on every prop, inline styles using tokens. |
| `components/design-system/tokenMap.ts` | The token map as data, rendered on `/design-system`. |
| `app/design-system/` | The `/design-system` page: foundations, token map, terminal feel and a demo of every component, with live content from Sanity. |
| `docs/design-system/components.json` | Every component: path, description, exports, props with types and docs. |
| `docs/design-system/components/<group>/<Name>.prompt.md` | Usage notes: when to use it, an example, behavior details. |
| `docs/design-system/token-map.md` | Token → value → the `app/globals.css` variable or hardcoded value it replaces. |
| `docs/design-system/readme.md` | Content and visual foundations, the decisions taken, caveats. |

## Which component for what

| You need | Use | Notes |
| -- | -- | -- |
| Any link in nav or prose that should feel "terminal" | `BracketLink` | `[Label]`; hover fills mint, black text, scale 1.1; active drops the brackets. |
| Site header / footer | `SiteHeader`, `SiteFooter` | Header is sticky black with the ASCII fluid behind it. |
| "Back to blog" style link | `BackLink` | |
| Button / call to action | `Button` | `primary` (mint), `secondary` (white), `outline`. `lg` for section CTAs. Square. |
| Any image | `SiteImage` | Never a raw `<img>`. Follows the global dither switch. |
| Image that must always be dithered | `DitheredImage` | Floyd–Steinberg, mint on black, stepped-fade photo reveal on hover. |
| 3D model (STL) | `ModelViewer` | CRT terminal: power-on, boot log, phosphor wireframe, rotation bar. |
| YouTube video | `YouTubeEmbed` (`media/YouTubeEmbed.tsx`) | Full width at 16:9, full screen allowed. A helper RichText and the post/project hero share, not a listed component. |
| Any Portable Text body (post, project, flex page, bio, service) | `RichText` | Takes the Sanity Portable Text body. Code, image, video, YouTube, 3D model and divider blocks use the pieces in this table; left and right images use `MediaWrap`. |
| Image or video with text wrapping around it | `MediaWrap` | `align` left / right / full; Pretext flows each line of `text`; rich `children` use a CSS float; 24px gap all round. |
| Balanced title, clamped intro, shrink-wrapped label | `WrapText` | `mode` balance / clamp / shrink. Pretext. |
| Code | `CodeBlock` | Phosphor theme (`--code-*`) on react-syntax-highlighter (Prism), highlighted for the block's language. |
| Citations at the end of a post | `Sources` + `Cite` | `[01]` rows; `Cite n` jumps down, "↩ back" jumps up. |
| Links inside a post ("docs here", "code here") | `LinkList` | Title as the link, short URL under it. Never a bare URL as link text. |
| Page title, post date/read time | `PageTitle`, `PostMeta` | |
| Table of contents | `TableOfContents` | |
| Blog list item | `PostCard` | |
| Portfolio item | `ProjectCard` | `kind` client (mint) / personal (white). |
| Home page project preview | `ProjectTile` | Pass `surface` to match the section. |
| "Read next" | `RecommendedPostCard` | |
| Service row | `ServiceItem` | |
| Author box / home hero | `AuthorBio`, `ProfileIntro` | |
| Typing effect | `Typewriter` | |
| Tags and filtering | `Tag`, `TagFilter`, `ClearFiltersButton` | A `Tag` without `href` or `onClick` is a plain label (project page). |
| Notice bar, loading | `Banner`, `Spinner`, `ProgressBar` | Banner has no red; it's white with black text. |
| Testimonial | `Testimonial` | Dithered portrait that reveals the photo. |
| ASCII background / portrait | `AsciiFluid`, `AsciiPortrait` | `AsciiFluid` wraps the site's own `components/ui/ascii-fluid.tsx`. |

If nothing fits, compose from tokens and existing components before inventing a new pattern. Check `components.json` or the `<Name>Props` interface for exact props.

## Rules

Do:
- Use tokens (`var(--mint)`, `var(--space-4)`, `var(--text-h2)`), never raw hex or px that a token covers. Names are in `components/design-system/tokens.css`; meanings in `token-map.md`.
- Keep it dark: page is `--background` (black), text `--foreground` (white).
- Use mint as a fill with black text (`--primary` / `--primary-foreground`) or as ASCII ink. On black, links are `--color-link`; visited `--color-link-visited`.
- On mint or white blocks (`--surface-mint`, `--surface-paper`), text is black and links are teal (`--color-link-on-light`).
- Keep shapes square (`--radius: 0`). Only photos get `--radius-photo`.
- Headings h1–h3 use `--font-display` (Silkscreen). Everything else `--font-mono`.
- Hover = mint fill + black text, or a small scale (`--scale-link-hover` 1.1, `--scale-card-hover` 1.01).
- Card titles: 0.1rem underline, 0.2rem offset; black on mint cards, mint on white or gray.
- Honor `prefers-reduced-motion`.
- Keep copy as written on the site (typos included) unless asked to edit it.

Don't:
- Add light mode, red, blue, gradients, shadows, emoji or rounded UI.
- Use a raw `<img>`; use `SiteImage`.
- Underline links by default (bracket text and color mark them).
- Use the shadcn gray or color defaults; the tokens replace them.
- Use non-brand hues outside code blocks. `--code-*` colors are for `CodeBlock` only.
- Put a component outside `DesignSystemRoot` while the tokens are scoped: `var(--mint)` means nothing there.

## Global switches

| Switch | Where | Values |
| -- | -- | -- |
| Image treatment for the whole system | `components/design-system/media/imageStyle.ts` → `IMAGE_STYLE` | `"dither"` (current) or `"photo"`. One image can opt out with `treatment="photo"`. MediaWrap images are `photo` for now. |
| Link color | `components/design-system/tokens.css` → `--color-link` | `--mint-vivid` (#32fc7a). |

## Dependencies and gotchas

- **Tokens are scoped.** They live on `[data-design-system]`, not `:root`, because `app/globals.css` already defines `--background`, `--primary`, `--radius`, `--color-link` and others with today's values. Code that resolves a token in JavaScript (DitheredImage, ModelViewer) must do it inside the component's own element, not on `document.body`.
- **Pretext** (`WrapText`, `MediaWrap`) is the `@chenglou/pretext` npm package (1.0.0), loaded on first use. Its `layoutNextLineRange` takes `(prepared, width, cursor)`. Both components fall back to normal CSS wrapping until Pretext and the font load.
- **three.js** (`ModelViewer`) is the installed `three` package, loaded when the viewer scrolls into view.
- **Icons**: Font Awesome through `@fortawesome/react-fontawesome`, as on the rest of the site. Only `faCircleXmark` and `faArrowUpRightFromSquare` are used.
- **Images and CORS**: the dither reads pixels on a canvas, which needs a CORS-readable image. `cdn.sanity.io` answers cross-origin requests only from the origins in the Sanity project's CORS list (the site, Vercel previews, localhost:3000). So the components load Sanity and Unsplash images through the site's own optimizer, `/_next/image` (`media/imageSrc.ts`), which works from any origin. STL files still load straight from the CDN, so a dev server on an unlisted port can't show a model.
- **Inline styles** can't use media queries. Components wrap with flexbox and grid instead of switching at exactly 1200px. In page code, use the `desktop:` (1200px) breakpoint.
- **Links**: components that take an `href` (Button, PostCard, ProjectTile) render it through `navigation/SiteLink.tsx`: a `next/link` for a path on the site (client-side navigation and prefetch), a plain `<a>` for other sites, `mailto:`, `/design-system` or a `target`. Tag uses `next/link` for its `href` too.
- **Imports inside `components/design-system/`** are relative with an explicit `.ts`/`.tsx` extension, so `npm test` (plain Node) can load them. The few that need the site (`RichText`) use `@/` paths.

## Using components

```tsx
import { DesignSystemRoot } from '@/components/design-system/DesignSystemRoot'
import { Button } from '@/components/design-system/actions/Button'

export default function Page() {
  return (
    <DesignSystemRoot>
      <Button href="/resume" size="lg">View / Download Resume</Button>
    </DesignSystemRoot>
  )
}
```

Components that keep state or listen to the pointer are client components (`'use client'`); pass them serializable props from a server component.

## Changing the system

Adding or changing a component:
1. Write or edit `components/design-system/<group>/<Name>.tsx` (JSDoc on every prop of `<Name>Props`) and `docs/design-system/components/<group>/<Name>.prompt.md` (when to use, example, behavior).
2. Add a demo to the matching section in `app/design-system/sections/`. A test fails when a component in `components.json` has no file, no export or no demo.
3. Update its entry in `docs/design-system/components.json`.
4. Update the component list and any rule it affects in `readme.md`, and this file's "Which component for what" table.
5. If you added or changed a token, update `tokens.css`, `tokenMap.ts`, `token-map.md` and the Foundations section of the page. A test fails when a token in tokens.css has no row in `tokenMap.ts`.

Removing something: delete its `.tsx` and `.prompt.md`, its demo, and its mentions in `readme.md`, this file and `components.json`.

Open decisions are listed at the end of `readme.md` and on Linear REP-241.
