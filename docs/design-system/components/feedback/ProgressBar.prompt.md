Progress bar: a mint fill that grows over a set time, then advances something (the testimonial rotation, the /screen kiosk).

```jsx
<ProgressBar duration={30} onComplete={next} cycleKey={index} />
```

- `loop` restarts the bar every time it fills, for timers that run forever (the kiosk) and for docs.
- Track is black at 15% so it reads on white surfaces.
- Fill was #2ecc71; now --primary mint.
