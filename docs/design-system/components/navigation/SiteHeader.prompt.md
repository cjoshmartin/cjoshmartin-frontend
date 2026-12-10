Site header: the sticky black bar at the top of every page, with the mint ASCII-fluid background and centered bracket-link nav.

```jsx
<SiteHeader activeHref="/blog" />
```

- Padding 2rem 2rem 1rem, nav gap 12px, text at --text-h3.
- The ASCII background uses 8px cells and only draws where the pointer moves (`animate={false}`).
- `showAscii={false}` for a plain black bar.
