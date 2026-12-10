Clear filters: a full-width white bar with a 2rem circle-x icon and "Clear Filters". Show only when a filter is active.

```jsx
{hasFilters && <ClearFiltersButton onClick={clear} />}
```

- Slides down 20px and fades in, 0.2s after it appears (CSS `translate`, so the hover scale still works).
- Hover scales to 1.02.
