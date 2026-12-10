Site image: use this for every image. It renders the house dither (Floyd–Steinberg 1px, mint on black, stepped-fade reveal on hover) or a plain photo, following one switch in `components/design-system/media/imageStyle.ts`.

```jsx
<SiteImage src={thumb} alt="SIMON app screens" width={480} height={320} />
<SiteImage src={photo} treatment="photo" />  {/* opt one image out */}
```

- Revert the whole system to plain photos: set `IMAGE_STYLE = "photo"` in imageStyle.ts.
- `tone="white"` for white dots.
- Cards pass their hover state as `revealed`, so hovering anywhere on the card (title included) reveals the photo with the same stepped fade.
