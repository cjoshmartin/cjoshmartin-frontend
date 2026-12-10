/*
 * The token map: every token in tokens.css, its value, and the `app/globals.css` variable or
 * hardcoded value it replaces. From the export's token-map.md (docs/design-system/token-map.md);
 * /design-system renders it as a table and REP-242 follows it to apply the tokens site-wide.
 *
 * Text in backticks renders as code.
 */

export interface TokenMapRow {
  /** Every token the row covers, as declared in tokens.css. */
  tokens: string[]
  /** How the first column reads, when it isn't the tokens joined with commas (for a range). */
  label?: string
  value: string
  replaces: string
}

export interface TokenMapGroup {
  title: string
  /** Source file in the export. */
  source: string
  note?: string
  /** Show a column of color swatches (see rowSwatches). */
  swatches?: boolean
  /**
   * Show a last Preview column: "type" sets each type token on sample text (see rowTypePreview);
   * "layout" draws each spacing, radius, border or layout token (see rowLayoutPreview);
   * "motion" runs each motion token as a looping transition (see rowMotionPreview).
   */
  previews?: 'type' | 'layout' | 'motion'
  /** Code shown in a CodeBlock under the table, to preview the group's colors together. */
  example?: string
  rows: TokenMapRow[]
}

/**
 * The colors a row's swatch column shows, as CSS colors.
 *  - A range (a row with a `label`, like --chart-1 … --chart-5): one per token, since they differ.
 *  - Aliases that share a value (--card, --popover, --sidebar): one, for the first token.
 *  - No token: the row's value itself (a color-mix()).
 * `var(--token)` resolves to the token on :root, so the swatch is the color the site uses.
 */
export function rowSwatches(row: TokenMapRow): string[] {
  if (row.tokens.length === 0) return [row.value]
  if (row.label) return row.tokens.map((token) => `var(${token})`)
  return [`var(${row.tokens[0]})`]
}

/** A type token's preview: sample text with one CSS property set to each token. */
export interface TypePreview {
  property: 'fontFamily' | 'fontWeight' | 'fontSize' | 'lineHeight'
  text: string
  /** One per token. A range labels each with its step (light, 12, …). */
  samples: Array<{ token: string; label?: string }>
}

const typeProperties: Array<[prefix: string, property: TypePreview['property']]> = [
  ['--font-weight-', 'fontWeight'],
  ['--font-', 'fontFamily'],
  ['--text-', 'fontSize'],
  ['--leading-', 'lineHeight'],
]

/**
 * What the Type table's Preview column shows for a row: the property the row's tokens set, and
 * the sample text it's set on. A range (a row with a `label`) gets "Aa" per token, labeled; one
 * token gets a phrase. Null for a row with no type token.
 */
export function rowTypePreview(row: TokenMapRow): TypePreview | null {
  const first = row.tokens[0]
  const match = first && typeProperties.find(([prefix]) => first.startsWith(prefix))
  if (!match) return null
  const [prefix, property] = match
  if (row.label) return { property, text: 'Aa', samples: row.tokens.map((token) => ({ token, label: token.slice(prefix.length) })) }
  const text = property === 'lineHeight' ? 'Two lines\nof text' : property === 'fontSize' ? 'Who Am I?' : 'Who Am I? [Blog] 0123'
  return { property, text, samples: [{ token: first }] }
}

/** How the Spacing, radius, layout table's Preview column draws a row's token. */
export type LayoutPreviewKind = 'space' | 'radius' | 'frame' | 'ascii-frame' | 'width' | 'breakpoint' | 'height'

const layoutKinds: Array<[prefix: string, kind: LayoutPreviewKind]> = [
  ['--space-', 'space'],
  ['--radius', 'radius'],
  ['--border-frame', 'frame'],
  ['--border-ascii', 'ascii-frame'],
  ['--content-max', 'width'],
  ['--breakpoint-', 'breakpoint'],
  ['--footer-height', 'height'],
]

/**
 * What the Spacing, radius, layout table's Preview column draws for a row: a bar as wide as a
 * space, a box with a radius or a border, a 1:10 bar or track for the 1200px widths, a bar as
 * tall as the footer. Null for a row with no such token.
 */
export function rowLayoutPreview(row: TokenMapRow): { kind: LayoutPreviewKind; token: string } | null {
  const token = row.tokens[0]
  const match = token && layoutKinds.find(([prefix]) => token.startsWith(prefix))
  return match ? { kind: match[1], token } : null
}

/** How the Motion table's Preview column runs a row's token. */
export type MotionPreviewKind = 'duration' | 'easing' | 'scale-link' | 'scale-card'

const motionKinds: Array<[prefix: string, kind: MotionPreviewKind]> = [
  ['--duration-', 'duration'],
  ['--ease-', 'easing'],
  ['--scale-link-', 'scale-link'],
  ['--scale-card-', 'scale-card'],
]

/**
 * What the Motion table's Preview column runs for a row: a dot crossing a track (a duration, or
 * an ease over 1s), or a link or card scaling to its hover scale. Null for a row with no such token.
 */
export function rowMotionPreview(row: TokenMapRow): { kind: MotionPreviewKind; token: string } | null {
  const token = row.tokens[0]
  const match = token && motionKinds.find(([prefix]) => token.startsWith(prefix))
  return match ? { kind: match[1], token } : null
}

/**
 * The Code table's example: short enough to read at a glance, and it uses every --code-* color
 * (CodeBlock's Prism theme: comment, keyword, function, string, number, type, line numbers).
 */
export const CODE_EXAMPLE = `// Teaser for a post card: the first 280 characters
async function teaser(slug: string): Promise<string> {
  const res = await fetch(\`/api/posts/\${slug}\`)
  const post: Post = await res.json()
  return post.body.slice(0, 280) + "…"
}`

const textScale = [12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 54, 60]

export const TOKEN_MAP: TokenMapGroup[] = [
  {
    title: 'Colors',
    source: 'tokens/colors.css',
    swatches: true,
    rows: [
      { tokens: ['--black'], value: '#000000', replaces: '`black` literals (layout.module.css .header, .nav-link, Footer)' },
      { tokens: ['--white'], value: '#ffffff', replaces: '`white` literals' },
      { tokens: ['--mint'], value: '#85ffa7', replaces: '`#85ffa7` literals (layout.module.css, projects.module.css, Nav.tsx, layout.tsx); `#2ecc71` (TestimonialProgress fill)' },
      { tokens: ['--mint-vivid'], value: '#32fc7a', replaces: '`#27f661` (link green)' },
      { tokens: ['--mint-dim'], value: '#64b375', replaces: 'visited link; `#008000` edge lines in STLFileArea.tsx' },
      { tokens: ['--teal'], value: '#006666', replaces: '`#006666` (intro.module.css .clickableLink)' },
      { tokens: ['--teal-dim'], value: '#004d4d', replaces: 'new: visited link on light surfaces' },
      { tokens: ['--gray-1'], value: '#1a1a1a', replaces: '`oklch(0.205 0 0)`' },
      { tokens: ['--gray-2'], value: '#2b2b2b', replaces: '`oklch(0.269 0 0)`, `oklch(1 0 0 / 10%)`, `oklch(1 0 0 / 15%)`' },
      { tokens: ['--gray-3'], value: '#444444', replaces: '`oklch(0.371 0 0)`, `oklch(0.439 0 0)`' },
      { tokens: ['--gray-4'], value: '#777777', replaces: '`oklch(0.556 0 0)`, `#666` (blogpost.module.css)' },
      { tokens: ['--gray-5'], value: '#a3a3a3', replaces: '`oklch(0.708 0 0)`' },
      { tokens: ['--gray-6'], value: '#d4d4d4', replaces: '`oklch(0.87 0 0)`' },
      { tokens: ['--gray-7'], value: '#f0f0f0', replaces: '`#f0f0f0` (RecommendatedPostItem)' },
      { tokens: ['--background'], value: 'var(--black)', replaces: '`--background`, `--secondary-color`' },
      { tokens: ['--foreground'], value: 'var(--white)', replaces: '`--foreground`, `--third-color`, `--font-color`' },
      { tokens: ['--primary'], value: 'var(--mint)', replaces: '`--primary`, `--primary-color`' },
      { tokens: ['--primary-foreground'], value: 'var(--black)', replaces: '`--primary-foreground`' },
      { tokens: ['--color-link'], value: 'var(--mint-vivid)', replaces: '`--color-link` (#27f661), `--cursor-color`' },
      { tokens: ['--color-link-visited'], value: 'var(--mint-dim)', replaces: '`--color-link-visited` (green), `--visted-link-color`' },
      { tokens: ['--surface-mint'], value: 'var(--mint)', replaces: '`background-color: var(--primary-color)` on section blocks' },
      { tokens: ['--surface-paper'], value: 'var(--white)', replaces: '`background-color: var(--third-color)` on section blocks' },
      { tokens: ['--on-surface-light'], value: 'var(--black)', replaces: '`color: var(--secondary-color)` / `black` on mint and white blocks' },
      { tokens: ['--color-link-on-light'], value: 'var(--teal)', replaces: '`#006666`' },
      { tokens: ['--color-link-visited-on-light'], value: 'var(--teal-dim)', replaces: 'new' },
      { tokens: ['--card', '--popover', '--sidebar'], value: 'var(--gray-1)', replaces: 'same names (`oklch(0.205 0 0)`)' },
      {
        tokens: ['--card-foreground', '--popover-foreground', '--secondary-foreground', '--accent-foreground', '--sidebar-foreground', '--sidebar-accent-foreground'],
        value: 'var(--white)',
        replaces: 'same names (`oklch(0.985 0 0)`)',
      },
      { tokens: ['--secondary', '--muted', '--accent', '--sidebar-accent'], value: 'var(--gray-2)', replaces: 'same names (`oklch(0.269 0 0)`)' },
      { tokens: ['--muted-foreground'], value: 'var(--gray-5)', replaces: 'same name (`oklch(0.708 0 0)`)' },
      { tokens: ['--destructive'], value: 'var(--white)', replaces: 'same name (`oklch(0.704 0.191 22.216)`); `red` in UnlistedBanner → white surface, black text' },
      { tokens: ['--border', '--input', '--sidebar-border'], value: 'var(--gray-2)', replaces: 'same names (white at 10% / 15%)' },
      { tokens: ['--ring', '--sidebar-ring'], value: 'var(--gray-4)', replaces: 'same names (`oklch(0.556 0 0)`)' },
      {
        tokens: ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'],
        label: '--chart-1 … --chart-5',
        value: 'mint, gray-6, gray-5, gray-4, gray-3',
        replaces: 'same names',
      },
      { tokens: ['--sidebar-primary'], value: 'var(--mint)', replaces: 'same name (blue `oklch(0.488 0.243 264.376)`)' },
      { tokens: ['--sidebar-primary-foreground'], value: 'var(--black)', replaces: 'same name' },
      { tokens: ['--ascii-ink'], value: 'var(--mint)', replaces: '`color="#85ffa7"` on LazyAsciiFluid (layout.tsx, Nav.tsx)' },
      { tokens: ['--ascii-paper'], value: 'var(--black)', replaces: '`backgroundColor="#000000"` on LazyAsciiFluid' },
      {
        tokens: [],
        label: '(no token)',
        value: 'color-mix(in srgb, var(--background) 85%, transparent)',
        replaces: '`rgba(0,0,0,0.85)` / `0.8` overlays (blogpost, projectPage, PortfolioPreview, projects)',
      },
    ],
  },
  {
    title: 'Type',
    source: 'tokens/typography.css, tokens/fonts.css',
    previews: 'type',
    note: 'IBM type scale: 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 54, 60. Roles point at scale steps.',
    rows: [
      { tokens: ['--font-mono'], value: '"IBM Plex Mono", ui-monospace, …', replaces: '`IBM_Plex_Mono` className in app/layout.tsx' },
      { tokens: ['--font-display'], value: '"Silkscreen", var(--font-mono)', replaces: 'new: h1–h3 (were IBM Plex Mono bold)' },
      {
        tokens: ['--font-weight-light', '--font-weight-regular', '--font-weight-medium', '--font-weight-semibold', '--font-weight-bold'],
        label: '--font-weight-light … --font-weight-bold',
        value: '300, 400, 500, 600, 700',
        replaces: 'weights 100–700 in app/layout.tsx (100 and 200 dropped)',
      },
      {
        tokens: textScale.map((size) => `--text-${size}`),
        label: '--text-12 … --text-60',
        value: textScale.map((size) => `${size}px`).join(', '),
        replaces: 'new: the IBM type scale',
      },
      { tokens: ['--text-caption'], value: 'var(--text-12)', replaces: 'h5 (0.83em), h6 (0.67em), `<small>`' },
      { tokens: ['--text-body'], value: 'var(--text-14)', replaces: '`body { font-size: 14px }`; Tailwind `text-sm`' },
      { tokens: ['--text-h4'], value: 'var(--text-14)', replaces: 'h4 (1em)' },
      { tokens: ['--text-h3'], value: 'var(--text-16)', replaces: 'h3 (1.17em ≈ 16.4px)' },
      { tokens: ['--text-nav'], value: 'var(--text-16)', replaces: '`.header { font-size: 1rem }`, UnlistedBanner 1rem' },
      { tokens: ['--text-h2'], value: 'var(--text-20)', replaces: 'h2 (1.5em = 21px); `.title { font-size: 1.5em }`' },
      { tokens: ['--text-h1'], value: 'var(--text-28)', replaces: 'h1 (2em = 28px)' },
      { tokens: ['--text-display'], value: 'var(--text-32)', replaces: '`--text-heading` (2rem)' },
      { tokens: ['--text-button-lg'], value: 'var(--text-18)', replaces: '`text-lg` on large buttons' },
      { tokens: ['--text-kiosk'], value: 'var(--text-24)', replaces: '`/screen` `font-size: 1.5rem`' },
      { tokens: ['--leading-body'], value: '1.5', replaces: '`body { line-height: 1.5 }`' },
      { tokens: ['--leading-heading'], value: '1.2', replaces: 'new (headings inherited 1.5)' },
    ],
  },
  {
    title: 'Code',
    source: 'tokens/colors.css',
    note: 'REP-242: CodeBlock highlights with react-syntax-highlighter (Prism) and a style object built from these tokens (`PHOSPHOR_PRISM_STYLE`), in place of CodeArea.tsx and `gruvboxDark`.',
    example: CODE_EXAMPLE,
    rows: [
      { tokens: ['--code-bg', '--code-border'], value: 'var(--gray-1), var(--gray-2)', replaces: '`gruvboxDark` background in CodeArea.tsx' },
      { tokens: ['--code-fg'], value: 'var(--gray-6)', replaces: 'gruvbox foreground' },
      { tokens: ['--code-keyword'], value: 'var(--mint)', replaces: 'gruvbox keyword red' },
      { tokens: ['--code-function'], value: '#5ce9f0 (soft cyan)', replaces: 'gruvbox function yellow' },
      { tokens: ['--code-string'], value: '#f5cb70 (soft amber)', replaces: 'gruvbox string green' },
      { tokens: ['--code-number'], value: '#e3bdff (soft lilac)', replaces: 'gruvbox number pink' },
      { tokens: ['--code-type'], value: '#9bd5ff (soft blue)', replaces: 'new: types and classes' },
      { tokens: ['--code-comment'], value: 'var(--gray-5)', replaces: 'gruvbox comment' },
      { tokens: ['--code-line-number'], value: 'var(--gray-4)', replaces: 'gruvbox line numbers' },
    ],
  },
  {
    title: 'Spacing, radius, layout',
    source: 'tokens/spacing.css',
    previews: 'layout',
    rows: [
      { tokens: ['--space-1'], value: '0.25rem', replaces: '`5px`, `0.3rem` gaps' },
      { tokens: ['--space-2'], value: '0.5rem', replaces: '`0.5rem`, `8px`, `0.4rem`' },
      { tokens: ['--space-3'], value: '0.75rem', replaces: 'nav `gap: 12px`' },
      { tokens: ['--space-4'], value: '1rem', replaces: '`1rem`' },
      { tokens: ['--space-6'], value: '1.5rem', replaces: 'new' },
      { tokens: ['--space-8'], value: '2rem', replaces: '`2rem`' },
      { tokens: ['--radius'], value: '0', replaces: '`--radius` (0.625rem); `.ctaLink border-radius: 5%`' },
      { tokens: ['--radius-photo'], value: '1rem', replaces: '`--radius-card` (1rem); `.profileImage`, `.authorImage`' },
      { tokens: ['--border-frame'], value: '2px', replaces: '`border: solid white 2px` (preview thumbnails)' },
      { tokens: ['--border-ascii'], value: '4px 6px', replaces: '`border-width: 4px 6px` (TestimonialCard .image)' },
      { tokens: ['--content-max'], value: '1200px', replaces: '`.innerBodyContent { max-width: 1200px }`' },
      { tokens: ['--breakpoint-desktop'], value: '1200px', replaces: '`--breakpoint-desktop` (same)' },
      { tokens: ['--footer-height'], value: '50px', replaces: '`--footer-height` (same)' },
    ],
  },
  {
    title: 'Motion',
    source: 'tokens/motion.css',
    previews: 'motion',
    rows: [
      { tokens: ['--duration-fast'], value: '150ms', replaces: '`.nav-link` transitions (0.15s)' },
      { tokens: ['--duration-base'], value: '300ms', replaces: 'navFadeIn 0.3s; card hover 0.2s / 0.3s' },
      { tokens: ['--duration-slow'], value: '500ms', replaces: 'ASCII → photo opacity 0.5s' },
      { tokens: ['--ease-standard'], value: 'ease', replaces: '`ease`, `ease-in-out`' },
      { tokens: ['--ease-out'], value: 'ease-out', replaces: 'navFadeIn' },
      { tokens: ['--scale-link-hover'], value: '1.1', replaces: '`.nav-link:hover { transform: scale(1.1) }`' },
      { tokens: ['--scale-card-hover'], value: '1.01', replaces: '`scale(1.01)` on Services and RecommendatedPost' },
    ],
  },
]

/** The legacy aliases app/globals.css had: REP-242 replaced each use with the semantic token above and removed them. */
export const REMOVED_TOKENS = ['--primary-color', '--secondary-color', '--third-color', '--font-color', '--cursor-color', '--visted-link-color']

/** Every token the map has a row for. */
export function mappedTokens(groups: TokenMapGroup[] = TOKEN_MAP): Set<string> {
  return new Set(groups.flatMap((group) => group.rows.flatMap((row) => row.tokens)))
}
