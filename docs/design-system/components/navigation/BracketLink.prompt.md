Bracket link: the site's link style, text wrapped in square brackets. Use for navigation and for standalone links like email or GitHub.

```jsx
<BracketLink title="Blog" href="/blog" />
<BracketLink title="Home" href="/" active />
<BracketLink variant="inline" title="contact@cjoshmartin.com" href="mailto:contact@cjoshmartin.com" onLight />
```

- `variant="nav"` (default): `[Title]` on black, padding 0.5rem. Hover: mint background, black text, scale 1.1 over 150ms. Active: brackets removed, mint background, black text.
- `variant="inline"`: `[ link ]`, brackets outside the anchor. Pass `onLight` on mint/white surfaces to use teal.
- `state` forces a state for docs.
