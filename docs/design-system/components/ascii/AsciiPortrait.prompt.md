Portrait: a person's photo in a 4px/6px black frame, drawn with the house dither (Floyd–Steinberg, 1px, mint or white dots on black; white on a mint block, mint on a white one, unless `tone` says otherwise). Hovering cross-fades to the real photo. Used for testimonial portraits.

```jsx
<AsciiPortrait photoUrl="/andy.jpg" alt="Andy Fate" />
<AsciiPortrait photoUrl="/andy.jpg" alt="Andy Fate" tone="white" />
```

- Testimonial size: 208 × 200.
- Replaces the character-based ASCII art; `rows` is only a fallback when there's no photo.
- Sanity and Unsplash photos load through the site's own image optimizer (`media/imageSrc.ts`), so the canvas can read them from any origin. A photo from another host must allow CORS, otherwise the plain photo shows.
