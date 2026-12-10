Site header: the sticky black bar at the top of every page, with the mint ASCII-fluid background and centered bracket-link nav.

```jsx
<SiteHeader activeHref="/blog" />
```

- Padding 2rem 2rem 1rem, nav gap 12px, text at --text-h3.
- The ASCII background uses 8px cells and only draws where the pointer moves (`animate={false}`).
- The nav slides down 20px and fades in on load (`--duration-base`, ease-out).
- `showAscii={false}` for a plain black bar.
- `activeHref` marks the one link whose href matches. When the active link depends on more than the href, give each link its own `active`; it wins over `activeHref`. The site does this with `siteNavLinks(pathname)` from `lib/siteChrome.ts`: Home on `/` only, Portfolio on any path containing "projects", Blog on any path containing "blog".
- The site renders it through `SiteNav` (`app/components/layout/SiteNav.tsx`), a client component in `app/layout.tsx` that reads the path with `usePathname()`. The root layout doesn't re-render on client-side navigation (next/link), so a header given the path once by the server would keep the first page's link active.
- `style` overrides the header's own styles. The site passes `width: 100vw; margin-left: calc(50% - 50vw)` so the bar spans the window while it sits in the 1200px content column.

```jsx
<SiteHeader links={siteNavLinks(pathname)} style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)' }} />
```
