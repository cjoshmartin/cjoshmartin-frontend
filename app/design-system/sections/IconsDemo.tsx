'use client'

import { useState, type CSSProperties } from 'react'

import { Button } from '../../../components/design-system/actions/Button.tsx'
import { CodeBlock } from '../../../components/design-system/content/CodeBlock.tsx'
import { PixelIcon } from '../../../components/design-system/icons/PixelIcon.tsx'
import { bestFit, MASTER_SIZES, type MasterSize } from '../../../components/design-system/icons/pixelGrid.ts'
import { PIXEL_ICONS, pixelIconsByGroup, type PixelIconName } from '../../../components/design-system/icons/registry.ts'
import styles from './IconsDemo.module.css'
import { Block, lbl, Row, Spec } from './ui.tsx'

/*
 * The pixel icons, from the handoff's "Pixel Icon Library" page: the whole set by group, the four
 * masters of the selected icon on a debug grid, the selected icon across the type scale, icons in
 * context, and usage. Click an icon in the set to inspect it.
 */

/** The type scale steps the icons are checked at, and the token each is named for. */
export const ICON_TYPE_SCALE: [token: string, px: number][] = [
  ['--text-caption', 12],
  ['--text-body', 14],
  ['--text-h3', 16],
  ['--text-button-lg', 18],
  ['--text-h2', 20],
  ['--text-kiosk', 24],
  ['--text-h1', 28],
  ['--text-display', 32],
  ['--text-48', 48],
]

const SAMPLE: PixelIconName[] = ['arrow-right', 'copy', 'brand-github', 'mail', 'terminal', 'database', 'cpu', 'brand-typescript', 'brand-react']

/** Scale at which the Masters block draws each master. */
const INSPECT_SCALE = 8

/** Where on the type scale an icon draws master `n`, e.g. "14, 16, 18px ×1 · 28, 32px ×2". */
function masterUse(name: PixelIconName, n: MasterSize): string {
  const masters = PIXEL_ICONS[name].masters
  if (!masters[n]) return 'not drawn: falls back to the nearest master'
  const byScale = new Map<number, number[]>()
  for (const [, px] of ICON_TYPE_SCALE) {
    const fit = bestFit(px, masters)
    if (fit.master === n) byScale.set(fit.scale, [...(byScale.get(fit.scale) ?? []), px])
  }
  if (!byScale.size) return n === 5 ? 'below 10px only' : 'not used on the type scale'
  return Array.from(byScale, ([scale, sizes]) => `${sizes.join(', ')}px ×${scale}`).join(' · ')
}

const groupLabel: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 'var(--text-caption)',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--gray-5)',
}

const chip: CSSProperties = { display: 'inline-flex', gap: 6, alignItems: 'baseline', border: '1px solid var(--gray-2)', padding: '4px 8px' }

const USAGE = `import { PixelIcon } from '@/components/design-system/icons/PixelIcon'

// Fits the font size it inherits and sits on the baseline in currentColor.
<a href="https://github.com/cjoshmartin">GitHub <PixelIcon name="external-link" /></a>

// Known text size: renders on the server, no client JS.
<PixelIcon name="arrow-right" size={14} />

// Icon only: give it an accessible name.
<button><PixelIcon name="x" label="Close" /></button>`

export function IconsDemo() {
  const [selected, setSelected] = useState<PixelIconName>('external-link')
  const groups = pixelIconsByGroup()
  const scaleIcons = [selected, ...SAMPLE.filter((name) => name !== selected)]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <p style={{ margin: 0, color: 'var(--gray-6)', maxWidth: 680 }}>
        Tabler outline icons redrawn as 1px bitmaps. Each icon has up to four hand-drawn masters, 5, 7, 9 and 11 pixels, and draws the one
        that matches the cap height of its text at a whole-pixel scale. The main symbol is solid; containers are dithered. Detailed logos
        skip the masters too small to read and fall back to the nearest drawn size.
      </p>

      <Block title="Set" note={`${Object.keys(PIXEL_ICONS).length} icons · PixelIcon, components/design-system/icons/`}>
        {groups.map(({ group, names }) => (
          <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={groupLabel}>
              {group} · {names.length}
            </span>
            <div className={styles.set}>
              {names.map((name) => (
                <button key={name} type="button" className={styles.tile} aria-pressed={name === selected} onClick={() => setSelected(name)}>
                  <span className={styles.glyph}>
                    <PixelIcon name={name} />
                  </span>
                  <span className={styles.name}>{name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Block>

      <Block title="Masters" note="Click an icon in the set to inspect it. Faint dots mark the dithered pixels the dither drops.">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 12 }}>
          <span style={{ color: 'var(--mint)' }}>{selected}</span>
          <span style={lbl}>
            {PIXEL_ICONS[selected].group} ·{' '}
            <a href={`https://tabler.io/icons/icon/${selected}`} target="_blank" rel="noreferrer" style={{ color: 'var(--gray-6)' }}>
              Tabler source <PixelIcon name="external-link" size={12} />
            </a>
          </span>
        </div>
        <Row align="flex-end" gap={24}>
          {MASTER_SIZES.map((n) => (
            <Spec key={n} label={`${n} · ${masterUse(selected, n)}`} style={{ maxWidth: 200 }}>
              {PIXEL_ICONS[selected].masters[n] ? (
                <PixelIcon name={selected} master={n} scale={INSPECT_SCALE} grid />
              ) : (
                <div
                  style={{
                    width: n * INSPECT_SCALE,
                    height: n * INSPECT_SCALE,
                    border: '1px dashed var(--gray-3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--gray-4)',
                  }}
                >
                  —
                </div>
              )}
            </Spec>
          ))}
        </Row>
      </Block>

      <Block title="Type scale" note="The selected icon, then a sample from each group, beside text at each step. The size it draws is master × scale.">
        <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--gray-2)' }}>
          {ICON_TYPE_SCALE.map(([token, px]) => {
            const fit = bestFit(px, PIXEL_ICONS[selected].masters)
            return (
              <div
                key={token}
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 16, padding: '8px 0', borderBottom: '1px solid var(--gray-1)' }}
              >
                <span style={{ ...lbl, width: 232, flexShrink: 0 }}>
                  {token} · {px} · {fit.master}×{fit.scale}
                </span>
                <div
                  style={{ flex: '1 1 320px', minWidth: 0, fontSize: `var(${token})`, lineHeight: 1.5, display: 'flex', flexWrap: 'wrap', gap: '0.6em', alignItems: 'baseline' }}
                >
                  <span>Docs</span>
                  {scaleIcons.map((name) => (
                    <PixelIcon key={name} name={name} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </Block>

      <Block title="In context">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, border: '1px solid var(--gray-2)', padding: 24 }}>
          <p style={{ margin: 0, maxWidth: 640 }}>
            Release notes live on{' '}
            <a href="https://github.com/cjoshmartin" style={{ color: 'var(--color-link)' }}>
              GitHub <PixelIcon name="external-link" />
            </a>{' '}
            and are updated every Friday. The install script is one line <PixelIcon name="arrow-right" />{' '}
            <code style={{ background: 'var(--gray-1)', padding: '2px 6px' }}>npx create-site</code>
          </p>
          <Row gap={12}>
            <Button variant="outline" size="lg">
              <span>
                Open demo <PixelIcon name="external-link" />
              </span>
            </Button>
            <Button size="lg">
              <span>
                Download <PixelIcon name="download" />
              </span>
            </Button>
            <Button variant="outline">
              <span>
                Copy <PixelIcon name="copy" />
              </span>
            </Button>
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, color: 'var(--mint)' }}>
              <PixelIcon name="circle-check" /> Copied
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, color: 'var(--gray-5)', fontSize: 'var(--text-caption)' }}>
              Dismiss <PixelIcon name="x" />
            </span>
          </Row>
          <Row gap={20} align="baseline">
            {(
              [
                ['brand-github', 'GitHub'],
                ['brand-linkedin', 'LinkedIn'],
                ['brand-x', 'X'],
                ['brand-youtube', 'YouTube'],
                ['mail', 'Email'],
                ['rss', 'RSS'],
              ] as const
            ).map(([name, text]) => (
              <a key={name} href="#icons" style={{ display: 'inline-flex', gap: 6, alignItems: 'baseline', color: 'var(--color-link)' }}>
                <PixelIcon name={name} />
                {text}
              </a>
            ))}
          </Row>
          <Row gap={8}>
            {(
              [
                ['brand-typescript', 'TypeScript'],
                ['brand-react', 'React'],
                ['brand-nextjs', 'Next.js'],
                ['brand-python', 'Python'],
                ['brand-docker', 'Docker'],
                ['database', 'Postgres'],
              ] as const
            ).map(([name, text]) => (
              <span key={name} style={{ ...chip, fontSize: 'var(--text-caption)' }}>
                <PixelIcon name={name} />
                {text}
              </span>
            ))}
          </Row>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 'var(--font-weight-bold)',
              fontSize: 'var(--text-h1)',
              lineHeight: 1.2,
              display: 'flex',
              gap: 12,
              alignItems: 'baseline',
            }}
          >
            Projects <PixelIcon name="arrow-right" />
          </div>
        </div>
      </Block>

      <Block
        title="Usage"
        note="To add a Tabler icon, ask an agent for it by name or tabler.io link. It follows docs/design-system/pixel-icons.md: npm run icons:tabler -- <name> traces it, the masters are drawn by hand, npm run icons:check checks them."
      >
        <CodeBlock code={USAGE} showLineNumbers={false} />
      </Block>
    </div>
  )
}
