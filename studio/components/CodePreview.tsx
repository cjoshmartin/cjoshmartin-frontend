import {Box, Card, Flex, Label, Text} from '@sanity/ui'
import type {CSSProperties} from 'react'
import {PrismLight} from 'react-syntax-highlighter'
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
import type {PreviewProps} from 'sanity'

import {COLORS, MONO_FAMILY} from '../theme/tokens'

/*
 * A code block in a rich text field (the body), highlighted as the site shows it (REP-240
 * follow-up). Sanity's own preview colors code with CodeMirror and the Studio theme, which sorts
 * code into other kinds than the site's Prism does, so the colors never quite matched. This uses
 * the site's highlighter and its phosphor theme: the same as CodeBlock in
 * components/design-system/content/CodeBlock.tsx, which test/code-preview.test.ts compares it with.
 */

/** Sanity code block language → the Prism grammar that highlights it (as on the site). */
const LANGUAGES = {bash, cpp, css, go, html: markup, javascript, json, markup, python, typescript, yaml}
for (const [name, grammar] of Object.entries(LANGUAGES)) PrismLight.registerLanguage(name, grammar)

const comment: CSSProperties = {color: 'var(--code-comment)', fontStyle: 'italic'}
const keyword: CSSProperties = {color: 'var(--code-keyword)'}
const fn: CSSProperties = {color: 'var(--code-function)'}
const string: CSSProperties = {color: 'var(--code-string)'}
const number: CSSProperties = {color: 'var(--code-number)'}
const type: CSSProperties = {color: 'var(--code-type)'}
const plain: CSSProperties = {color: 'var(--code-fg)'}

/** The site's phosphor theme as a Prism style object (PHOSPHOR_PRISM_STYLE in CodeBlock.tsx). */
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
  'code[class*="language-"]': {color: 'var(--code-fg)', fontFamily: 'var(--font-mono)', whiteSpace: 'pre'},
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
  linenumber: {color: 'var(--code-line-number)', fontStyle: 'normal'},
}

/** The line numbers, as on the site. */
const LINE_NUMBER_STYLE: CSSProperties = {
  minWidth: '2.25em',
  paddingRight: '1em',
  textAlign: 'right',
  userSelect: 'none',
}

/**
 * The site tokens the style object names (components/design-system/tokens.css), set on the
 * preview only, so nothing else in the Studio sees them.
 */
export const CODE_TOKENS = {
  '--code-bg': COLORS.gray1,
  '--code-border': COLORS.gray2,
  '--code-fg': COLORS.gray6,
  '--code-keyword': COLORS.mint,
  '--code-function': COLORS.codeFunction,
  '--code-string': COLORS.codeString,
  '--code-number': COLORS.codeNumber,
  '--code-type': COLORS.codeType,
  '--code-comment': COLORS.gray5,
  '--code-line-number': COLORS.gray4,
  '--font-mono': MONO_FAMILY,
  '--text-14': '14px',
} as const

interface CodeValue {
  code?: string
  language?: string
  filename?: string
}

/** The preview of a `code` block in the body: its file name and language, then the code. */
export function CodePreview(props: PreviewProps & {selection?: CodeValue}) {
  // Inline code (a short label in a line of text) stays Sanity's.
  if (props.layout === 'inline') return props.renderDefault(props)
  const {code, language, filename} = props.selection ?? {}
  return (
    <Card padding={3} style={CODE_TOKENS as CSSProperties} data-testid="code-preview">
      {filename || language ? (
        <Flex align="center" justify="flex-end" paddingBottom={2}>
          {filename ? (
            <Box flex={1}>
              <Text size={1}>
                <code>{filename}</code>
              </Text>
            </Box>
          ) : null}
          {language ? <Label muted>{language}</Label> : null}
        </Flex>
      ) : null}
      <PrismLight
        language={language}
        style={PHOSPHOR_PRISM_STYLE}
        showLineNumbers
        lineNumberStyle={LINE_NUMBER_STYLE}
      >
        {(code ?? '').replace(/\n$/, '')}
      </PrismLight>
    </Card>
  )
}
