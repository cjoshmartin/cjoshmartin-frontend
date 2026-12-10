import { Fragment, type ReactNode } from 'react'

import { REMOVED_TOKENS, rowSwatches, rowTypePreview, TOKEN_MAP, type TokenMapGroup, type TokenMapRow } from '../../../components/design-system/tokenMap.ts'
import { CodeBlock } from '../../../components/design-system/content/CodeBlock.tsx'
import { lbl } from './ui.tsx'

/*
 * The token map (components/design-system/tokenMap.ts): every token, its value, and the
 * app/globals.css variable or hardcoded value it replaces when REP-242 applies the tokens.
 */

const cell = { padding: '6px 12px 6px 0', borderBottom: '1px solid var(--gray-2)', verticalAlign: 'top', textAlign: 'left' } as const
const code = { fontFamily: 'var(--font-mono)', color: 'var(--mint)' } as const
// A gray border, so black and near-black swatches still show on the black page.
const swatch = { display: 'inline-block', width: 16, height: 16, border: '1px solid var(--gray-3)', verticalAlign: 'middle' } as const

/** Text with `backticks` as code. */
function withCode(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={i} style={code}>
        {part.slice(1, -1)}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

/** The Type table's Preview cell: sample text with the row's property set to each of its tokens. */
function TypePreviewCell({ row }: { row: TokenMapRow }) {
  const preview = rowTypePreview(row)
  if (!preview) return null
  const { property, text, samples } = preview
  if (property === 'lineHeight') {
    // A gray block, so the height of the two lines shows.
    return (
      <div data-preview={property} data-preview-token={samples[0]!.token} style={{ display: 'inline-block', whiteSpace: 'pre-line', background: 'var(--gray-2)', padding: '0 6px', fontSize: 'var(--text-14)', lineHeight: `var(${samples[0]!.token})` }}>
        {text}
      </div>
    )
  }
  const base = { fontSize: 'var(--text-16)', lineHeight: 1.2 }
  if (samples.length === 1) {
    return (
      <span data-preview={property} data-preview-token={samples[0]!.token} style={{ ...base, [property]: `var(${samples[0]!.token})` }}>
        {text}
      </span>
    )
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '8px 14px' }}>
      {samples.map(({ token, label }) => (
        <span key={token} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <span data-preview={property} data-preview-token={token} style={{ ...base, [property]: `var(${token})` }}>
            {text}
          </span>
          <span style={{ color: 'var(--gray-5)', fontSize: 'var(--text-caption)' }}>{label}</span>
        </span>
      ))}
    </div>
  )
}

function Group({ group }: { group: TokenMapGroup }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: 'var(--text-16)' }}>
        {group.title} <span style={{ ...lbl, fontFamily: 'var(--font-mono)', textTransform: 'none' }}>({group.source})</span>
      </h3>
      {group.note && <div style={lbl}>{withCode(group.note)}</div>}
      <div style={{ overflowX: 'auto' }}>
        <table data-token-map="" style={{ borderCollapse: 'collapse', width: '100%', minWidth: 640, fontSize: 'var(--text-caption)' }}>
          <thead>
            <tr>
              {group.swatches && (
                <th style={{ ...cell, width: 1 }}>
                  <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Color</span>
                </th>
              )}
              <th style={{ ...cell, color: 'var(--gray-5)', width: group.previews ? '22%' : '30%' }}>Token</th>
              <th style={{ ...cell, color: 'var(--gray-5)', width: group.previews ? '18%' : '25%' }}>Value</th>
              <th style={{ ...cell, color: 'var(--gray-5)' }}>Replaces</th>
              {group.previews && <th style={{ ...cell, color: 'var(--gray-5)', width: '30%' }}>Preview</th>}
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row) => (
              <tr key={row.label ?? row.tokens.join(',')} data-tokens={row.tokens.join(' ')}>
                {group.swatches && (
                  <td style={cell}>
                    {/* At most three squares a line (the chart row has five), so the column stays narrow. */}
                    <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4, width: 56 }}>
                      {rowSwatches(row).map((color) => (
                        <span key={color} data-swatch={color} aria-hidden="true" style={{ ...swatch, background: color }}></span>
                      ))}
                    </span>
                  </td>
                )}
                <td style={cell}>
                  <code style={code}>{row.label ?? row.tokens.join(', ')}</code>
                </td>
                <td style={cell}>{row.value}</td>
                <td style={cell}>{withCode(row.replaces)}</td>
                {group.previews && (
                  <td style={cell}>
                    <TypePreviewCell row={row} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {group.example && (
        <div data-token-example="" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          <div style={lbl}>Example · CodeBlock with these tokens</div>
          <CodeBlock code={group.example} language="typescript" />
        </div>
      )}
    </div>
  )
}

export function TokenMap() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <p style={{ margin: 0, color: 'var(--gray-5)', maxWidth: 720 }}>
        Every token in components/design-system/tokens.css, with the app/globals.css variable or hardcoded value it replaces. The tokens
        apply only inside this page until REP-242 rolls them out.
      </p>
      {TOKEN_MAP.map((group) => (
        <Group key={group.title} group={group} />
      ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 'var(--text-16)' }}>Removed with no replacement</h3>
        <div style={lbl}>
          {REMOVED_TOKENS.map((token, i) => (
            <Fragment key={token}>
              {i > 0 && ', '}
              <code style={code}>{token}</code>
            </Fragment>
          ))}{' '}
          are legacy aliases: use the semantic token listed above.
        </div>
      </div>
    </div>
  )
}
