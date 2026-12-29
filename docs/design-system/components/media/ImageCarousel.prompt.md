Image carousel: images and videos side by side in a post or project body, which readers move through one at a time. Clicking an image or video opens it enlarged over the page. Built on shadcn's carousel (Embla) and dialog (Base UI) in `components/ui`; the Studio's Carousel block (blog post and project bodies only) renders as this through `RichText`.

```jsx
<ImageCarousel
  images={[
    { key: 'a', src: strip800, largeSrc: large2400, largeWidth: 1080, width: 800, height: 1733, alt: 'Login screen', caption: 'Logging in' },
    { key: 'b', src: …, largeSrc: …, largeWidth: 1600, width: 800, height: 600, alt: 'The badge' },
    { kind: 'video', key: 'c', src: convertedMp4Url, caption: 'Unlocking the door' },
  ]}
/>
```

- Images per view, by the column's width: up to 3 from 900px, up to 2 from 600px, 1 on phones, and never more than the carousel has (2 images on desktop: half the row each). Container queries apply it, so the server renders it.
- Each arrow press, swipe or left/right key moves one image. Nothing moves on its own (no autoplay). The arrows are disabled at the ends; the arrows and the counter ("2 / 5" for one image in view, "1–3 / 5" for several) hide where every image fits.
- Frames: every image sits whole (`object-fit: contain`) in a frame of the same size, as tall as the tallest image at the slide's width, at most 700px when any image is portrait and 550px otherwise (`carouselLayout.ts`, using `mediaHeight.ts`). Captions sit under their images.
- Enlarged view: the image as large as the screen allows (never wider than its file), its caption, arrows, left/right keys and an "N / M" counter for the other images. Esc, the close button or a click outside the image closes it. The strip then shows the image last viewed, and focus goes to it. The page doesn't scroll behind it.
- Screen readers: a region named "Image carousel" with the role description "carousel", slides labelled "N of M", and the enlarged view is a dialog named after the image's alt text.
- Videos (`kind: 'video'`, the converted MP4): muted, looping and inline in the strip, playing only while at least half of one is on screen (no `autoplay`, `preload="metadata"`). Enlarged, the video plays with the player's controls, muted to start. A video's size is read in the browser, so its frame grows to fit once it loads if it is taller than the images. Its name is its caption, or "Video N of M".
- Reduced motion: the arrows and keys jump instead of scrolling, and the enlarged view doesn't fade.
- Icons: the pixel `chevron-left`, `chevron-right` and `x`; the Studio block uses `carousel-horizontal`.
- Spec: `docs/carousel-spec.md` (CAROUSEL, and CAROUSELVIDEO for videos).
