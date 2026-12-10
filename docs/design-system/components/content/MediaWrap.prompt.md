Media wrap: an image or video in a post with the paragraph flowing around it. Left and right float the media at 42% of the column and Pretext lays each line out at the width left beside it, then full width below. Full puts the media across the column with the text underneath.

```jsx
<MediaWrap align="left" src={photo} alt="…" caption="Fig. 1" text={paragraph} />
<MediaWrap align="right" kind="video" src={clip} text={paragraph} />
<MediaWrap align="full" src={hero} text={paragraph} />
```

- Spacing is even: the same 24px `gap` above, beside and below the media.
- For blog post bodies; shown at the 720px article width.
- Matches the site's three rich-text image layouts (left, right, full-width).
- Images show as plain photos here for now (SiteImage `treatment="photo"`), not dithered; videos play muted on loop.
- A video beside text (left, right) is as tall as its own aspect ratio needs at the media width, so a phone recording shows whole instead of cropped to `mediaHeight`. Full-width videos and images keep `mediaHeight`.
- Below about 80px of room beside the media, lines go full width under it.
- Falls back to CSS float until Pretext loads.
- RichText doesn't use it yet: its left and right image layouts render full width until REP-242.
