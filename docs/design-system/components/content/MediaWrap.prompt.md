Media wrap: an image or video in a post with the paragraph flowing around it. Left and right float the media at 42% of the column and Pretext lays each line out at the width left beside it, then full width below. Full puts the media across the column with the text underneath.

```jsx
<MediaWrap align="left" src={photo} alt="…" caption="Fig. 1" text={paragraph} />
<MediaWrap align="right" kind="video" src={clip} text={paragraph} />
<MediaWrap align="full" src={hero} text={paragraph} />
<MediaWrap align="left" src={photo} mediaAspect={0.75}><p>Text with <a href="/x">a link</a>.</p></MediaWrap>
```

- Spacing is even: the same 24px `gap` above, beside and below the media.
- For blog post bodies; shown at the 720px article width.
- Matches the site's three rich-text image layouts (left, right, full-width).
- Images show as plain photos here for now (SiteImage `treatment="photo"`), not dithered; videos play muted on loop.
- A video is as tall as its own aspect ratio needs, so a phone recording shows whole instead of cropped to `mediaHeight`: beside text (left, right) at the media width; full width across the column, at most 550px tall and letterboxed. Images without `mediaAspect` keep `mediaHeight`.
- Full with no `text` or `children` renders just the media (RichText's full-width images and videos). `mediaMaxWidth` caps full-width media, centered, so a small image is never blown up.
- `controls` gives a video the player controls (RichText's body videos have them).
- Below about 80px of room beside the media, lines go full width under it.
- Falls back to CSS float until Pretext loads.
- Rich content: pass `children` in place of `text` (paragraphs with links and marks, as RichText does for left and right images). Pretext only measures plain text, so rich content always uses the CSS float, contained so the media never hangs into what follows.
- `mediaAspect` (height / width) shows an image whole at its own ratio instead of cropped to `mediaHeight`.
