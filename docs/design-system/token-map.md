# Token map: REP-241 → app/globals.css

Every token in this design system as a CSS custom property, with the variable or hardcoded value it replaces in cjoshmartin-frontend. For REP-242.

In this repo all the tokens are in `components/design-system/tokens.css`, on `:root`, and `app/globals.css` imports it, so they apply to every page (REP-242). The "Replaces" column records what each token replaced in `app/globals.css` and the site's components. The export's `tokens/*.css` file names below say which group each token belongs to. `components/design-system/tokenMap.ts` holds this table as data for the page, and a test keeps it in step with tokens.css.

## Colors (tokens/colors.css)

| Token | Value | Replaces |
| -- | -- | -- |
| `--black` | #000000 | `black` literals (layout.module.css .header, .nav-link, Footer) |
| `--white` | #ffffff | `white` literals |
| `--mint` | #85ffa7 | `#85ffa7` literals (layout.module.css, projects.module.css, Nav.tsx, layout.tsx); `#2ecc71` (TestimonialProgress fill) |
| `--mint-vivid` | #32fc7a | `#27f661` (link green) |
| `--mint-dim` | #64b375 | visited link; `#008000` edge lines in STLFileArea.tsx |
| `--teal` | #006666 | `#006666` (intro.module.css .clickableLink) |
| `--teal-dim` | #004d4d | new: visited link on light surfaces |
| `--gray-1` | #1a1a1a | `oklch(0.205 0 0)` |
| `--gray-2` | #2b2b2b | `oklch(0.269 0 0)`, `oklch(1 0 0 / 10%)`, `oklch(1 0 0 / 15%)` |
| `--gray-3` | #444444 | `oklch(0.371 0 0)`, `oklch(0.439 0 0)` |
| `--gray-4` | #777777 | `oklch(0.556 0 0)`, `#666` (blogpost.module.css) |
| `--gray-5` | #a3a3a3 | `oklch(0.708 0 0)` |
| `--gray-6` | #d4d4d4 | `oklch(0.87 0 0)` |
| `--gray-7` | #f0f0f0 | `#f0f0f0` (RecommendatedPostItem) |
| `--background` | var(--black) | `--background`, `--secondary-color` |
| `--foreground` | var(--white) | `--foreground`, `--third-color`, `--font-color` |
| `--primary` | var(--mint) | `--primary`, `--primary-color` |
| `--primary-foreground` | var(--black) | `--primary-foreground` |
| `--color-link` | var(--mint-vivid) | `--color-link` (#27f661), `--cursor-color` |
| `--color-link-visited` | var(--mint-dim) | `--color-link-visited` (green), `--visted-link-color` |
| `--surface-mint` | var(--mint) | `background-color: var(--primary-color)` on section blocks |
| `--surface-paper` | var(--white) | `background-color: var(--third-color)` on section blocks |
| `--on-surface-light` | var(--black) | `color: var(--secondary-color)` / `black` on mint and white blocks |
| `--color-link-on-light` | var(--teal) | `#006666` |
| `--color-link-visited-on-light` | var(--teal-dim) | new |
| `--card`, `--popover`, `--sidebar` | var(--gray-1) | same names (`oklch(0.205 0 0)`) |
| `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-foreground`, `--sidebar-accent-foreground` | var(--white) | same names (`oklch(0.985 0 0)`) |
| `--secondary`, `--muted`, `--accent`, `--sidebar-accent` | var(--gray-2) | same names (`oklch(0.269 0 0)`) |
| `--muted-foreground` | var(--gray-5) | same name (`oklch(0.708 0 0)`) |
| `--destructive` | var(--white) | same name (`oklch(0.704 0.191 22.216)`); `red` in UnlistedBanner → white surface, black text |
| `--border`, `--input`, `--sidebar-border` | var(--gray-2) | same names (white at 10% / 15%) |
| `--ring`, `--sidebar-ring` | var(--gray-4) | same names (`oklch(0.556 0 0)`) |
| `--chart-1` … `--chart-5` | mint, gray-6, gray-5, gray-4, gray-3 | same names |
| `--sidebar-primary` | var(--mint) | same name (blue `oklch(0.488 0.243 264.376)`) |
| `--sidebar-primary-foreground` | var(--black) | same name |
| `--ascii-ink` | var(--mint) | `color="#85ffa7"` on LazyAsciiFluid (layout.tsx, Nav.tsx) |
| `--ascii-paper` | var(--black) | `backgroundColor="#000000"` on LazyAsciiFluid |
| (no token) | color-mix(in srgb, var(--background) 85%, transparent) | `rgba(0,0,0,0.85)` / `0.8` overlays (blogpost, projectPage, PortfolioPreview, projects) |

## Type (tokens/typography.css, tokens/fonts.css)

IBM type scale: 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 54, 60 → `--text-12` … `--text-60`. Roles point at scale steps.

| Token | Value | Replaces |
| -- | -- | -- |
| `--font-mono` | "IBM Plex Mono", ui-monospace, … | `IBM_Plex_Mono` className in app/layout.tsx |
| `--font-display` | "Silkscreen", var(--font-mono) | new: h1–h3 (were IBM Plex Mono bold) |
| `--font-weight-light` … `--font-weight-bold` | 300, 400, 500, 600, 700 | weights 100–700 in app/layout.tsx (100 and 200 dropped) |
| `--text-caption` | var(--text-12) | h5 (0.83em), h6 (0.67em), `<small>` |
| `--text-body` | var(--text-14) | `body { font-size: 14px }`; Tailwind `text-sm` |
| `--text-h4` | var(--text-14) | h4 (1em) |
| `--text-h3` | var(--text-16) | h3 (1.17em ≈ 16.4px) |
| `--text-nav` | var(--text-16) | `.header { font-size: 1rem }`, UnlistedBanner 1rem |
| `--text-h2` | var(--text-20) | h2 (1.5em = 21px); `.title { font-size: 1.5em }` |
| `--text-h1` | var(--text-28) | h1 (2em = 28px) |
| `--text-display` | var(--text-32) | `--text-heading` (2rem) |
| `--text-button-lg` | var(--text-18) | `text-lg` on large buttons |
| `--text-kiosk` | var(--text-24) | `/screen` `font-size: 1.5rem` |
| `--leading-body` | 1.5 | `body { line-height: 1.5 }` |
| `--leading-heading` | 1.2 | new (headings inherited 1.5) |

## Code (tokens/colors.css)

| Token | Value | Replaces |
| -- | -- | -- |
| `--code-bg`, `--code-border` | var(--gray-1), var(--gray-2) | `gruvboxDark` background in CodeArea.tsx |
| `--code-fg` | var(--gray-6) | gruvbox foreground |
| `--code-keyword` | var(--mint) | gruvbox keyword red |
| `--code-function` | #5ce9f0 (soft cyan) | gruvbox function yellow |
| `--code-string` | #f5cb70 (soft amber) | gruvbox string green |
| `--code-number` | #e3bdff (soft lilac) | gruvbox number pink |
| `--code-type` | #9bd5ff (soft blue) | new: types and classes |
| `--code-comment` | var(--gray-5) | gruvbox comment |
| `--code-line-number` | var(--gray-4) | gruvbox line numbers |

REP-242: CodeBlock highlights with react-syntax-highlighter (Prism) and a style object built from these tokens (`PHOSPHOR_PRISM_STYLE`), in place of CodeArea.tsx and `gruvboxDark`.

## Spacing, radius, layout (tokens/spacing.css)

| Token | Value | Replaces |
| -- | -- | -- |
| `--space-1` | 0.25rem | `5px`, `0.3rem` gaps |
| `--space-2` | 0.5rem | `0.5rem`, `8px`, `0.4rem` |
| `--space-3` | 0.75rem | nav `gap: 12px` |
| `--space-4` | 1rem | `1rem` |
| `--space-6` | 1.5rem | new |
| `--space-8` | 2rem | `2rem` |
| `--radius` | 0 | `--radius` (0.625rem); `.ctaLink border-radius: 5%` |
| `--radius-photo` | 1rem | `--radius-card` (1rem); `.profileImage`, `.authorImage` |
| `--border-frame` | 2px | `border: solid white 2px` (preview thumbnails) |
| `--border-ascii` | 4px 6px | `border-width: 4px 6px` (TestimonialCard .image) |
| `--content-max` | 1200px | `.innerBodyContent { max-width: 1200px }` |
| `--breakpoint-desktop` | 1200px | `--breakpoint-desktop` (same) |
| `--footer-height` | 50px | `--footer-height` (same) |

## Motion (tokens/motion.css)

| Token | Value | Replaces |
| -- | -- | -- |
| `--duration-fast` | 150ms | `.nav-link` transitions (0.15s) |
| `--duration-base` | 300ms | navFadeIn 0.3s; card hover 0.2s / 0.3s |
| `--duration-slow` | 500ms | ASCII → photo opacity 0.5s |
| `--ease-standard` | ease | `ease`, `ease-in-out` |
| `--ease-out` | ease-out | navFadeIn |
| `--scale-link-hover` | 1.1 | `.nav-link:hover { transform: scale(1.1) }` |
| `--scale-card-hover` | 1.01 | `scale(1.01)` on Services and RecommendatedPost |

## Removed with no replacement

`--primary-color`, `--secondary-color`, `--third-color`, `--font-color`, `--cursor-color`, `--visted-link-color` were legacy aliases. REP-242 replaced every use with the semantic token listed above and removed them from `app/globals.css`.
