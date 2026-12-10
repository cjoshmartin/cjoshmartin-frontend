Tag filter: a label on a black chip followed by "All" and the top 10 tags by count.

```jsx
<TagFilter title="Technologies" tags={{ "React Native": 2, "Next.JS": 2 }} selected="Next.JS" onSelect={setTech} />
```

- On a server page, pass `tagHref` (tag, or null for All → URL) instead of `onSelect`; each tag is then a link. /projects builds them with `filterHref` in `app/projects/__components/projectFilters.ts`:

```jsx
<TagFilter title="Medium" tags={counts} selected={params.medium} tagHref={(tag) => filterHref(params, "medium", tag)} />
```

- The tags sit beside the label while 280px are left for them (they wrap inside), else under it, as on a phone.
