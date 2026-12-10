Dithered image: redraws a photo as a fine 1-bit stipple, mint dots on black, so it reads like an old screen. Hovering swaps to the real photo with a stepped fade: 6 hard steps over 0.6s.

```jsx
<DitheredImage src={photo} alt="Josh Martin" width={300} height={300} radius="var(--radius-photo)" />
```

- Defaults: Floyd–Steinberg, 1px, mint on black, stepped-fade reveal on hover.
- `tone="white"` for white dots (newspaper halftone). Mint and white are both approved; white suits white blocks. Use these unless there's a reason not to.
- Exposure is measured from the center of the frame (the face), so bright walls don't wash portraits out.
- Use for portraits and hero photos. Keep product screenshots as plain photos.
- Other looks, if needed: `pixelSize` 2–5 for grainier/chunkier, `algorithm="atkinson"` or `"bayer"`, `ink="var(--black)" paper="var(--mint)" invert` for black on mint, `mode="color"` to keep the photo's hues.
- Falls back to the plain photo if the image can't be read (no CORS).
- With `alt` it is `role="img"` named by the alt text. Without one (or `alt=""`) it is decorative: `aria-hidden`, no role or label, like an `<img alt="">`.
