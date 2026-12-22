Table of contents: the sticky 300px outline beside a blog post, drawn as a file tree like `tree` in a terminal, on black at 85%.

```jsx
<TableOfContents
  headings={[
    { id: "setup", title: "Setup", level: 2 },
    { id: "wiring", title: "Wiring", level: 3 },
    { id: "sources", title: "Sources", level: 2 },
  ]}
/>
```

```
On this page
├─ Setup
│  └─ Wiring
└─ Sources
```

- "On this page" (`--gray-5`) is the root. 1px `--gray-4` lines branch to each heading: a trunk runs down each list (├) and stops at its last heading with a corner (└).
- Headings nest under the nearest heading before them with a lower level. Skipped levels don't add depth: an h4 straight after an h2 is one step in, like an h3. `outlineTree()` in `navigation/outlineTree.ts` builds the tree; the markup is nested `<ul>`s, so screen readers hear the levels.
- Headings are white mono text. Hover or keyboard focus fills one mint with black text and turns its branch mint, 150ms.
- A long title wraps beside its branch, which stays on the first line.
- `collapsible` (blog posts use it): sub-headings start hidden. A heading that has them gets a 9px box where its branch leaves the trunk, like a classic tree view, with the pixel `plus` (closed) or `minus` (open) inside. The box toggles them; its button covers the space from just left of the trunk to the heading, so it's easier to hit than the box. Hover or focus fills the box mint. Following a heading's link opens its sub-headings too. The button has `aria-expanded` and `aria-controls`, and a closed sub-list is `hidden`, so it's out of the tab order.

```jsx
<TableOfContents headings={headings} collapsible />
```

```
On this page
⊞─ Setup        ⊞ = the 9px box, on the trunk where ├ would be
└─ Sources
```

- `followScroll` (blog posts use it, with `collapsible`): the heading being read is filled mint with black text (`aria-current="location"`), and the sections it sits in turn mint (text, branch and [−] box), so the path down to it lights up. The current heading is the last one whose top has passed 140px down the window (just below where a heading's #anchor lands), or at the very bottom of the page, the last heading in view. With `collapsible`, the sections on the path open as the reader scrolls into them and close again after: a section opened by hand stays open, and one closed by hand stays closed until the current heading changes. The column scrolls to keep the current heading in view. `activeId` forces the current heading, for demos. `currentHeading()` and `outlinePath()` hold the logic.

```jsx
<TableOfContents headings={headings} collapsible followScroll />
```

- Sticky at `top` (default 100px). An outline taller than the screen scrolls inside its column (thin gray scrollbar), so the last heading is always reachable.
- Hidden below 1200px on the site.
- Renders nothing for posts without headings.
