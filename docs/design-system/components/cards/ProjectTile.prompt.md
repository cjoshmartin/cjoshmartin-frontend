Project tile: a compact project preview for the home page grid (auto-fit, min 150px columns). Image in a 2px white frame, name, then small meta lines.

```jsx
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
  <ProjectTile name="SIMON - Malls, Mills & Outlets" client="Simon Property Group" mediums={["Mobile"]} />
</div>
```

- Sits on a mint or white section; text is black.
