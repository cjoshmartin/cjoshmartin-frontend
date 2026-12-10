/*
 * Code block, from app/components/PortableTextBody/CodeArea.tsx (react-syntax-highlighter with line
 * numbers), recolored with the --code-* phosphor theme. This is a light tokenizer for previews: comments, strings, keywords, numbers, calls.
 */
const KW =
  /^(async|await|function|const|let|var|return|new|delete|if|else|for|while|do|switch|case|break|continue|import|from|export|default|class|struct|enum|extends|public|private|protected|virtual|static|void|int|long|short|float|double|char|bool|auto|unsigned|signed|true|false|null|nullptr|undefined|this|try|catch|throw|typeof|instanceof|std|namespace|using)$/

/** One colored run of a line: its color (null for plain text), its text, and whether it's italic (comments). */
type Token = [color: string | null, text: string, italic?: boolean]

// Covers JS/TS and C/C++ (Arduino) well enough for mockups.
function tokenize(source: string): Token[] {
  const out: Token[] = []
  let line = source
  const pre = line.match(/^(\s*)(#\s*\w+)(.*)$/)
  if (pre) {
    out.push([null, pre[1]], ['var(--code-keyword)', pre[2]])
    line = pre[3]
  }
  const re = /(\/\/.*$)|(`[^`]*`|"[^"]*"|'[^']*'|<[\w./]+\.h>)|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|(\s+)|(.)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line)) !== null) {
    if (m[1]) out.push(['var(--code-comment)', m[1], true])
    else if (m[2]) out.push(['var(--code-string)', m[2]])
    else if (m[3]) out.push(['var(--code-number)', m[3]])
    else if (m[4]) out.push([KW.test(m[4]) ? 'var(--code-keyword)' : 'var(--code-function)', m[4]])
    else if (m[5])
      out.push([
        KW.test(m[5])
          ? 'var(--code-keyword)'
          : /^[A-Z][a-z0-9]+[A-Z]|^[A-Z][a-z]{2,}$|^[A-Z]{2,}[a-z]/.test(m[5])
            ? 'var(--code-type)'
            : /^[A-Z][A-Z0-9_]+$/.test(m[5])
              ? 'var(--code-number)'
              : null,
        m[5],
      ])
    else out.push([null, m[0]])
  }
  return out
}

/**
 * Code block in the phosphor theme (--code-* tokens), with line numbers.
 */
export interface CodeBlockProps {
  /** Source text. */
  code: string
  /** Default true. */
  showLineNumbers?: boolean
  /**
   * The code's language, as a Sanity code block stores it (for example "javascript" or "cpp").
   * Accepted and ignored for now: the tokenizer covers JS/TS and C/C++ (Arduino) without it.
   */
  language?: string
}

export function CodeBlock({ code = '', showLineNumbers = true }: CodeBlockProps) {
  const lines = code.replace(/\n$/, '').split('\n')
  return (
    <pre
      style={{
        margin: '0.5em 0',
        padding: '1em',
        overflow: 'auto',
        backgroundColor: 'var(--code-bg)',
        border: '1px solid var(--code-border)',
        color: 'var(--code-fg)',
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--text-14)',
        lineHeight: 1.5,
        tabSize: 4,
      }}
    >
      <code>
        {lines.map((line, i) => (
          <div key={i} style={{ display: 'flex' }}>
            {showLineNumbers && (
              <span
                aria-hidden="true"
                style={{ color: 'var(--code-line-number)', minWidth: '2.25em', paddingRight: '1em', textAlign: 'right', userSelect: 'none' }}
              >
                {i + 1}
              </span>
            )}
            <span style={{ whiteSpace: 'pre' }}>
              {tokenize(line).map(([c, t, it], j) => (
                <span key={j} style={c ? { color: c, fontStyle: it ? 'italic' : 'normal' } : undefined}>
                  {t}
                </span>
              ))}
            </span>
          </div>
        ))}
      </code>
    </pre>
  )
}
