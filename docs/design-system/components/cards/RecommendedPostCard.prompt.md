Recommended post card: one of three "read next" cards under a post. Light gray (--gray-7), image on top, title underlined in mint.

```jsx
<RecommendedPostCard title="Bluetooth Low Energy (BLE) with React Native and Arduino" minutes={27} intro="…" />
```

- Below 1200px the site shrinks it to 225px tall and hides the intro.
- The intro is clamped to 5 lines with CSS (`-webkit-line-clamp`, ending in "…"), not cut in JS, so the whole text, with its Visual Editing (stega) markers, stays in the page.
