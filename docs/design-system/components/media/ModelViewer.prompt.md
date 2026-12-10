Model viewer: an STL model on an old CRT screen. When it scrolls into view the tube powers on (a dot, then the frame grows out in echoing rings), boot text types out while the file downloads, and a segmented LOADING bar shows real progress. Then the model appears as a glowing wireframe and spins slowly.

```jsx
<ModelViewer src="/models/miata-key.stl" />
<ModelViewer src="/models/miata-key.stl" tone="white" />
```

- Lazy: three.js (the installed `three` package) and the STL only load once the viewer is 35% visible.
- The STL loads straight from the Sanity CDN, which answers cross-origin requests only from the origins in the Sanity project's CORS list (the site, Vercel previews, localhost:3000). From another origin it prints FAILED.
- After loading, the bar becomes a ROTATION dial (000°–359°). Crossing 360° ↔ 0° plays a short wrap with the border flaring: the fill blinks in and out for 0.4s in either direction (going forward, the old full fill also drops out behind it). Dragging the model or the bar stops the spin. Dragging the bar turns the model; turning the model moves the bar. A `[spinning]` / `[paused]` label shows which it is (the state, not the action); clicking it toggles the spin, and its tooltip says what a click does.
- Stopped for 10s with no input: the bar blinks, the model glitches (flickers for 0.4s), then the spin resumes. Moving the pointer out of the viewer resumes it right away, with the same glitch.
- Rotation is around the Y axis only; the model keeps a fixed slight tilt toward the viewer.
- Wireframe: creases of 10° or more, plus the outline of rounded sides (the smooth edges between a face turned to the camera and one turned away, found every frame by `silhouette.ts`), on a black body pushed back behind the lines, so back lines are hidden. Rendered like phosphor: low resolution upscaled soft, a slight blur and glow, fading motion trails, line flicker and an occasional 1px horizontal jitter.
- Reduced motion: no power-on animation, no auto-spin.
- On failure the boot text prints FAILED and the caption reads "(the 3D model could not be loaded)".
- `tone`: "mint" (default, brand) or "white" (monochrome terminal). Both are approved.
