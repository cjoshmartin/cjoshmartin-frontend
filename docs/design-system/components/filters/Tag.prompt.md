Tag: a filter link on black with a count in parentheses. The selected tag is mint with black text.

```jsx
<Tag label="React Native" count={2} />
<Tag label="All" active />
```

- Hover scales to 1.1.
- With `href` it is a next/link, so following a filter is a client-side navigation; with only `onClick` it is a `#` link.
- With neither `href` nor `onClick` it is a plain label (`<span>`): the same look, no hover. A project page lists its mediums and technologies this way: `<Tag label="React Native" />`.
- Used in TagFilter rows on the Portfolio page.
