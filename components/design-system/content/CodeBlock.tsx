import type { CSSProperties } from 'react'
import { PrismLight } from 'react-syntax-highlighter'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import cpp from 'react-syntax-highlighter/dist/esm/languages/prism/cpp'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import go from 'react-syntax-highlighter/dist/esm/languages/prism/go'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml'

/*
 * Code block, from app/components/PortableTextBody/CodeArea.tsx: react-syntax-highlighter (Prism)
 * with line numbers, recolored with the --code-* phosphor theme in place of `gruvboxDark`
 * (REP-242). The light build only carries the languages a Sanity code block can store
 * (CODE_LANGUAGES in studio/schemaTypes/constants.ts), plus TypeScript for the token map example.
 * Unlike CodeArea, it needs no client JavaScript: Prism runs where the block renders.
 */

/** Sanity code block language → the Prism grammar that highlights it. */
const LANGUAGES = { bash, cpp, css, go, html: markup, javascript, json, markup, python, typescript, yaml }
for (const [name, grammar] of Object.entries(LANGUAGES)) PrismLight.registerLanguage(name, grammar)

const comment: CSSProperties = { color: 'var(--code-comment)', fontStyle: 'italic' }
const keyword: CSSProperties = { color: 'var(--code-keyword)' }
const fn: CSSProperties = { color: 'var(--code-function)' }
const string: CSSProperties = { color: 'var(--code-string)' }
const number: CSSProperties = { color: 'var(--code-number)' }
const type: CSSProperties = { color: 'var(--code-type)' }
const plain: CSSProperties = { color: 'var(--code-fg)' }

/**
 * The phosphor theme as a Prism style object: a CSS-in-JS map from Prism token classes to styles.
 * Keywords mint, functions soft cyan, strings soft amber, numbers and constants soft lilac, types,
 * built-ins, keys and tags soft blue, comments gray italic, punctuation and the rest plain.
 */
export const PHOSPHOR_PRISM_STYLE: Record<string, CSSProperties> = {
  'pre[class*="language-"]': {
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
  },
  'code[class*="language-"]': { color: 'var(--code-fg)', fontFamily: 'var(--font-mono)', whiteSpace: 'pre' },
  comment,
  prolog: comment,
  doctype: comment,
  cdata: comment,
  shebang: comment,
  keyword,
  important: keyword,
  atrule: keyword,
  rule: keyword,
  directive: keyword,
  'directive-hash': keyword,
  function: fn,
  string,
  char: string,
  'attr-value': string,
  regex: string,
  url: string,
  inserted: string,
  'template-string': string,
  number,
  boolean: number,
  constant: number,
  symbol: number,
  entity: number,
  deleted: number,
  'class-name': type,
  // Built-in types and globals (string, Promise; Python's print; shell builtins like echo).
  builtin: type,
  property: type,
  key: type,
  tag: type,
  selector: type,
  'attr-name': type,
  namespace: type,
  punctuation: plain,
  operator: plain,
  variable: plain,
  // The line numbers: react-syntax-highlighter gives them the classes "comment linenumber", and
  // a class's style here wins over the lineNumberStyle prop, so undo the comment look by class.
  linenumber: { color: 'var(--code-line-number)', fontStyle: 'normal' },
}

/**
 * Inline code (the Code mark in a body): plain code text on the code block's background, with its
 * border, so it stands out from the text around it even though the site's text is monospace too.
 * The Studio's rich text editor draws it the same way (studio/theme/editor-css.ts).
 */
export const INLINE_CODE_STYLE: CSSProperties = {
  padding: '0.1em 0.35em',
  backgroundColor: 'var(--code-bg)',
  border: '1px solid var(--code-border)',
  color: 'var(--code-fg)',
  boxDecorationBreak: 'clone',
  WebkitBoxDecorationBreak: 'clone',
}

const LINE_NUMBER_STYLE: CSSProperties = {
  minWidth: '2.25em',
  paddingRight: '1em',
  textAlign: 'right',
  userSelect: 'none',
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
   * The code's language, as a Sanity code block stores it: python, javascript, json, css, markup,
   * html, go, bash, yaml or cpp (also typescript). None, or "text", shows plain text.
   */
  language?: string
  /**
   * Wrap long lines instead of scrolling (MEDIAWRAP: code beside a left or right image). A wrapped
   * line continues indented past the line numbers. An ancestor can turn it back off with the CSS
   * variable `--code-white-space: pre` (MediaWrap does, once its media is full width). Default false.
   */
  wrapLongLines?: boolean
}

/** Room the line numbers take (LINE_NUMBER_STYLE's width and padding): where a wrapped line continues. */
const LINE_NUMBER_GUTTER = '3.25em'

export function CodeBlock({ code = '', showLineNumbers = true, language, wrapLongLines = false }: CodeBlockProps) {
  // react-syntax-highlighter's own wrapLongLines makes each line a flex row of token spans and
  // keeps the theme's `white-space: pre`, so its lines never wrap: wrap them here instead. Each
  // line is a block with a hanging indent, the line number sits in the indent, and the code wraps
  // at any character (a long URL or flag has no spaces to break at).
  const wrap = wrapLongLines
    ? {
        wrapLines: true,
        codeTagProps: {
          className: language ? `language-${language}` : undefined,
          style: { ...PHOSPHOR_PRISM_STYLE['code[class*="language-"]'], whiteSpace: 'var(--code-white-space, pre-wrap)', overflowWrap: 'anywhere' } as CSSProperties,
        },
        lineProps: {
          style: showLineNumbers ? { display: 'block', paddingLeft: LINE_NUMBER_GUTTER, textIndent: `-${LINE_NUMBER_GUTTER}` } : { display: 'block' },
        },
      }
    : {}
  return (
    <PrismLight
      language={language}
      style={PHOSPHOR_PRISM_STYLE}
      showLineNumbers={showLineNumbers}
      // The line number would inherit the line's negative indent.
      lineNumberStyle={wrapLongLines ? { ...LINE_NUMBER_STYLE, textIndent: 0 } : LINE_NUMBER_STYLE}
      {...wrap}
    >
      {code.replace(/\n$/, '')}
    </PrismLight>
  )
}
