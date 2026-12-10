Progress bar: a segmented fill that grows over a set time, then advances something (the testimonial rotation, the /screen kiosk). Drawn like ModelViewer's LOADING bar, from the shared `feedback/segmentedBar.ts`: glowing 7px blocks with 2px gaps inside a 1px frame.

```jsx
<ProgressBar duration={20} onComplete={next} cycleKey={index} />
```

- `loop` restarts the bar every time it fills, for timers that run forever (the kiosk) and for docs.
- `tone`: `mint` (default) on dark surfaces, `black` on light ones (the home page's white testimonial block, with `glow={false}`), or `white`.
- `glow={false}` drops the phosphor glow (the drop shadow) around the frame and the blocks, and the frame's flare on the wrap, for flat bars on light surfaces. The blink and the old fill's flicker still play.
- `track={false}` drops the frame and shows the blocks alone. `height` includes the frame.
- Each time it fills and starts over (a `loop` lap, or a new `cycleKey` as the testimonials rotate) it plays the viewer's 360° → 0° wrap for 0.42s: the new fill blinks, the old full fill drops out in stepped flickers, and the frame's glow flares. Not on the first fill. Reduced motion skips it.
- Fill was #2ecc71, then a flat --primary mint on a 15% black track; since REP-242 it is the segmented bar.
- A timer calls `onComplete` every `duration` seconds, not the fill's `animationend`. With reduced motion the global rule in tokens.css cuts animations to 0ms, so the fill shows full at once, but the rotation still waits the whole `duration`.
