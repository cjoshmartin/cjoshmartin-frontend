ASCII fluid: the live WebGL background of mint glyphs on black. Place it inside a positioned container; it fills it and ignores pointer events.

```jsx
<div style={{ position: "relative", height: 300 }}>
  <AsciiFluid cellSize={8} animate={false} />
</div>
```

- Page background: `cellSize={12}`, `animate` on, fixed behind everything.
- Header: `cellSize={8}`, `animate={false}` (draws only where the pointer moves).
- Honors prefers-reduced-motion. Decorative: always aria-hidden.
