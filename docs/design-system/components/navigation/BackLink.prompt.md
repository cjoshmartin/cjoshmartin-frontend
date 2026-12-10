Back link: "<<< Go back", underlined on a black chip, sticky at the top-left of a detail page.

```jsx
<BackLink href="/projects" />
```

- Hover scales to 1.05.
- Padding 2rem from the top and left of the page.
- `sticky="desktop"` (project pages): sticky from 1200px up; below that it scrolls with the page and has no top padding.

```jsx
<BackLink href="/projects" sticky="desktop" />
```
