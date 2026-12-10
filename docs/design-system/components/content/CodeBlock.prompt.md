Code block: phosphor-terminal theme on --gray-1 with line numbers. Keywords mint, functions soft cyan, strings soft amber, types, built-ins, keys and tags soft blue, numbers and constants soft lilac, comments gray italic. The extra hues share mint's lightness and softness.

```jsx
<CodeBlock code={"const zip = new JSZip();"} language="javascript" />
```

- Highlights with react-syntax-highlighter's Prism light build and a style object built from the --code-* tokens (`PHOSPHOR_PRISM_STYLE`), in place of CodeArea's `gruvboxDark` (REP-242).
- Languages: the ones a Sanity code block can store (python, javascript, json, css, markup, html, go, bash, yaml, cpp) plus typescript. No language, or "text", shows plain text.
- Needs no client JavaScript: it renders where it's used (on the server in RichText).
