import { HoverDemo } from './HoverDemo.tsx'
import { Block, grid, lbl, Sw } from './ui.tsx'

/*
 * Foundations of the design system: colors, type, spacing, radius, borders, layout and motion.
 * A port of the export's preview/Foundations.jsx; the values shown are the tokens in
 * components/design-system/tokens.css.
 */

const grays: [string, string, string][] = [
  ['--gray-1', '#1a1a1a', 'card, popover'],
  ['--gray-2', '#2b2b2b', 'muted, border'],
  ['--gray-3', '#444444', 'chart'],
  ['--gray-4', '#777777', 'separators'],
  ['--gray-5', '#a3a3a3', 'muted text'],
  ['--gray-6', '#d4d4d4', 'chart'],
  ['--gray-7', '#f0f0f0', 'light card'],
]
const contrast: [string, string, string, string][] = [
  ['White on black', '#fff', '#000', '21.00:1'],
  ['Black on mint', '#000', '#85ffa7', '16.86:1'],
  ['Link on black', '#32fc7a', '#000', '15.34:1'],
  ['Visited on black', '#64b375', '#000', '8.25:1'],
  ['Teal on mint', '#006666', '#85ffa7', '5.45:1'],
  ['Teal on white', '#006666', '#fff', '6.79:1'],
  ['Muted on black', '#a3a3a3', '#000', '8.33:1'],
]
const merged: [string, string][] = [
  ['#27f661', '--color-link'],
  ['green', '--color-link-visited'],
  ['#2ecc71', '--mint'],
  ['#666', '--gray-4'],
  ['#f0f0f0', '--gray-7'],
  ['oklch(0.205 0 0)', '--gray-1'],
  ['oklch(0.269 0 0)', '--gray-2'],
  ['blue sidebar-primary', '--mint'],
  ['red', '--white (inverted banner)'],
  ['rgba(0,0,0,.8/.85)', '--background at 85%'],
]
const code: [string, string][] = [
  ['--code-bg', '#1a1a1a · gray-1'],
  ['--code-fg', '#d4d4d4 · gray-6'],
  ['--code-keyword', '#85ffa7 · mint'],
  ['--code-function', '#5ce9f0 · soft cyan'],
  ['--code-string', '#f5cb70 · soft amber'],
  ['--code-number', '#e3bdff · soft lilac'],
  ['--code-type', '#9bd5ff · soft blue'],
  ['--code-comment', '#a3a3a3 · gray-5'],
]

export function Colors() {
  return (
    <div>
      <Block title="Core">
        <div style={grid(130)}>
          <Sw c="#000" ring name="--background" val="#000000" />
          <Sw c="#fff" name="--foreground" val="#ffffff" />
          <Sw c="var(--mint)" name="--primary" val="#85ffa7 mint" />
          <Sw c="#000" ring name="--primary-foreground" val="#000000 on mint" />
        </div>
      </Block>
      <Block title="Links on black" note="Today's visited green is 4.09:1 and fails AA; --mint-dim is 8.25:1.">
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <Sw c="var(--mint-vivid)" name="--color-link" val="#32fc7a" />
          <Sw c="var(--mint-dim)" name="--color-link-visited" val="#64b375" />
          <span>
            Read the <a href="#colors">[Blog]</a> or{' '}
            <a href="#colors" style={{ color: 'var(--color-link-visited)' }}>
              [Portfolio]
            </a>{' '}
            (visited).
          </span>
        </div>
      </Block>
      <Block title="Light surfaces" note='Home sections alternate mint and white. Mark a block with data-surface="mint" or "paper".'>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <div data-surface="mint" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <b>--surface-mint</b>
            <span>Black text · 16.86:1</span>
            <span>
              [ <a href="#colors">contact@cjoshmartin.com</a> ] teal 5.45:1
            </span>
          </div>
          <div data-surface="paper" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <b>--surface-paper</b>
            <span>Black text · 21:1</span>
            <span>
              [ <a href="#colors">contact@cjoshmartin.com</a> ] teal 6.79:1
            </span>
          </div>
        </div>
      </Block>
      <Block title="Neutrals">
        <div style={grid(90)}>
          {grays.map(([n, h, u]) => (
            <Sw key={n} c={h} ring name={n} val={h + ' · ' + u} />
          ))}
        </div>
      </Block>
      <Block title="Contrast (WCAG)">
        <div style={grid(140)}>
          {contrast.map(([n, f, b, r]) => (
            <div key={n} style={{ background: b, color: f, padding: 12, outline: '1px solid var(--gray-2)', outlineOffset: -1 }}>
              <b style={{ fontSize: 20 }}>{r}</b>
              <div style={{ fontSize: 12 }}>{n}</div>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Merged colors">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '6px 24px' }}>
          {merged.map(([a, b]) => (
            <div key={a} style={{ display: 'flex', gap: 10 }}>
              <span style={{ flex: 1 }}>{a}</span>
              <span style={lbl}>→</span>
              <span style={{ color: 'var(--mint)' }}>{b}</span>
            </div>
          ))}
        </div>
      </Block>
      <Block
        title="Code"
        note="Keywords in brand mint; the other syntax hues match mint's lightness and softness (oklch L 0.86, C 0.12), so they sit with the theme. All 10:1+ on the code background."
      >
        <div style={grid(90)}>
          {code.map(([n, h]) => (
            <Sw key={n} c={h.split(' ')[0]} ring name={n} val={h} />
          ))}
        </div>
      </Block>
    </div>
  )
}

const weights: [number, string][] = [
  [300, 'Light'],
  [400, 'Regular'],
  [500, 'Medium'],
  [600, 'SemiBold'],
  [700, 'Bold'],
]
const scale = [12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 54, 60]
const roles: [string, string, string][] = [
  ['--text-display', '32px', 'Display'],
  ['--text-h1', '28px', 'Who Am I?'],
  ['--text-h2', '20px', 'Generating ZIP Files with Javascript'],
  ['--text-h3', '16px', 'Andy Fate // Partner @ NextMe // Client'],
  ['--text-body', '14px', 'Body copy sits at 14px with 1.5 line height.'],
  ['--text-caption', '12px', 'June 04, 2024 * read in 2 minutes'],
]

export function Type() {
  return (
    <div>
      <Block title="IBM Plex Mono · 300–700">
        {weights.map(([w, n]) => (
          <div key={w} style={{ display: 'flex', gap: 16, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <span style={{ ...lbl, width: 120 }}>
              {w} · {n}
            </span>
            <span style={{ fontWeight: w, fontSize: 20 }}>Who Am I? [Blog] 0123</span>
          </div>
        ))}
      </Block>
      <Block
        title="Silkscreen · headings h1–h3"
        note="Bitmap face, sets everything in caps. h1 and h2 bold, h3 regular. h4–h6 and all other text stay IBM Plex Mono."
      >
        <div style={{ fontFamily: 'var(--font-display)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 28, fontWeight: 700 }}>Who Am I?</span>
          <span style={{ fontSize: 20, fontWeight: 700 }}>Generating ZIP Files with Javascript</span>
          <span style={{ fontSize: 16 }}>Andy Fate // Partner @ NextMe</span>
        </div>
      </Block>
      <Block title="IBM type scale" note="Each step grows by 2px × (floor((n − 2) / 4) + 1), from 12px. Tokens --text-12 … --text-60.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {scale.map((s) => (
            <div key={s} style={{ display: 'flex', gap: 16, alignItems: 'baseline' }}>
              <span style={{ ...lbl, width: 80 }}>--text-{s}</span>
              <span style={{ fontSize: s, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>[Portfolio]</span>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Roles">
        {roles.map(([t, s, x]) => (
          <div key={t} style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 12, alignItems: 'baseline' }}>
            <span style={lbl}>
              {t} · {s}
            </span>
            <span style={{ fontSize: `var(${t})`, fontWeight: /body|caption/.test(t) ? 400 : 700, lineHeight: 1.25 }}>{x}</span>
          </div>
        ))}
      </Block>
    </div>
  )
}

const spaces: [string, string][] = [
  ['--space-1', '4px'],
  ['--space-2', '8px'],
  ['--space-3', '12px'],
  ['--space-4', '16px'],
  ['--space-6', '24px'],
  ['--space-8', '32px'],
]

export function Spacing() {
  return (
    <div>
      <Block title="Spacing">
        {spaces.map(([t, v]) => (
          <div key={t} style={{ display: 'grid', gridTemplateColumns: '120px 50px 1fr', gap: 8, alignItems: 'center' }}>
            <span style={lbl}>{t}</span>
            <span style={lbl}>{v}</span>
            <span style={{ height: 12, width: v, background: 'var(--mint)' }}></span>
          </div>
        ))}
      </Block>
      <Block title="Radius, borders">
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div data-surface="mint" style={{ width: 180, height: 90, padding: 12 }}>
              Blocks, buttons, tags
            </div>
            <span style={lbl}>--radius 0</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                width: 110,
                height: 90,
                borderRadius: 'var(--radius-photo)',
                background: 'repeating-linear-gradient(45deg, var(--gray-2) 0 6px, var(--gray-1) 6px 12px)',
              }}
            ></div>
            <span style={lbl}>--radius-photo 1rem</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ width: 110, height: 90, border: '2px solid #fff' }}></div>
            <span style={lbl}>--border-frame 2px</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                width: 110,
                height: 90,
                borderStyle: 'solid',
                borderColor: '#000',
                borderWidth: '4px 6px',
                background: '#000',
                outline: '1px solid var(--gray-3)',
              }}
            ></div>
            <span style={lbl}>--border-ascii 4px 6px</span>
          </div>
        </div>
      </Block>
      <Block title="Layout" note="One breakpoint, 1200px. Content column max 1200px; below it rows stack and go full width.">
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 300,
              maxWidth: '100%',
              height: 60,
              border: '1px solid var(--gray-3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              ...lbl,
            }}
          >
            ≥ 1200px · rows
          </div>
          <div
            style={{
              width: 80,
              height: 100,
              border: '1px solid var(--gray-3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              ...lbl,
            }}
          >
            &lt; 1200 stacked
          </div>
        </div>
      </Block>
      <div id="motion" style={{ scrollMarginTop: 24 }}>
        <Block
          title="Motion"
          note="150ms link hover (scale 1.1) · 300ms page fade-up and card hover (scale 1.01) · 500ms ASCII → photo. Reduced motion turns them off."
        >
          <div style={{ display: 'flex', gap: 16 }}>
            <HoverDemo />
          </div>
        </Block>
      </div>
    </div>
  )
}
