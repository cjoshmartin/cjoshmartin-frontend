Post card: the blog list item. The whole mint block is one link; image left, text right, "Read More" as a white pill-less button.

```jsx
<PostCard href="/blog/x" title="Generating ZIP Files with Javascript" minutes={2} date="June 04, 2024" intro="…" />
```

- Stacks below the image when narrow.
- Title weight 500, not bold.
- A site path (`/blog/…`) is a `next/link`: client-side navigation and prefetch, as the old blog list had.
