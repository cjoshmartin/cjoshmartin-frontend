Wrap text: put it inside a heading or paragraph and it lays the text out with Pretext (github.com/chenglou/pretext), which measures lines with the browser's font engine before paint.

```jsx
<h2><WrapText text={post.title} /></h2>                       {/* balanced */}
<p><WrapText text={post.intro} mode="clamp" lines={5} /></p>  {/* 5 lines + … */}
```

- balance (default): binary-searches the narrowest width that keeps the same line count, so lines come out even and the last word never sits alone. Use on all card and page titles.
- clamp: replaces `-webkit-line-clamp`; the full text goes in the title attribute.
- shrink: hugs the widest line, for chips and labels.
- Reads font, size, weight, letter spacing and text-transform from the parent, and re-lays out on resize.
- Falls back to normal wrapping until Pretext (the `@chenglou/pretext` npm package, loaded on first use) and the font load.
