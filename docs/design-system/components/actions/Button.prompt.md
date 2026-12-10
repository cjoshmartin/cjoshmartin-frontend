Button: square, medium-weight label. Primary is mint with black text; secondary is white; outline is black with a gray border.

```jsx
<Button size="lg" href="/resume" target="_blank" rel="noopener noreferrer">View / Download Resume</Button>
<Button variant="outline" href="/projects?project_type=PER">See More (Personal) Projects</Button>
```

- Hover lightens the fill (80–90%); outline hovers to --muted.
- Press nudges down 1px.
- Use lg for section calls to action.
- Without `href` it renders a `<button type="button">`. Pass `type="submit"` to send the form it sits in (the site's "Exit preview (Draft Mode)" button does).
- With `href` it is a link: a `next/link` for a path on the site (`/projects?…`, not `/design-system`), so it navigates client-side and prefetches, as the site's own links did; a plain `<a>` for other sites, `mailto:` or a `target` such as `_blank`. Pass `rel` with `target="_blank"`.
