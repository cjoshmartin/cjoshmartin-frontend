# Add image carousels to blog post and project bodies

ID: CAROUSEL (no Linear ticket). Branch `cjoshmartin/carousel`. PR title starts with `CAROUSEL:`. Staging test documents are titled `CAROUSEL test …`.

Decisions by Josh, 2026-12-19: images only; several images per view; no autoplay; clicking an image enlarges it, for carousel images only.

### What are we building?

An author can add a Carousel block to a blog post or project body in the Studio and fill it with images. The site shows it as a strip of images side by side that readers move through with arrows, swipes or arrow keys. Clicking an image opens it enlarged over the page.

### Why?

Posts with many screenshots or photos (builds, app screens) can show them together in a compact strip, instead of a long run of full-width images, and a reader can still see each one large.

### Done when

- AC-1: In a blog post or project body, Insert → Carousel adds a block holding 2 or more images. Each image needs alt text and can have a caption. A carousel with fewer than 2 images, or an image without alt text, can't be published. Other rich text (bios, services, testimonials, home page, flex pages) doesn't offer it.
- AC-2: On the site, a carousel shows up to 3 images at once on columns at least 900px wide, up to 2 on columns 600–899px, and 1 on columns under 600px (phones). When the carousel has fewer images than that, they share the row equally (2 images on desktop: half the column each). Each arrow press moves one image. Images show whole, never cropped, centered in frames of equal height. Captions show under their images.
- AC-3: Readers can move by the previous and next arrows, by swiping or dragging, and by the left and right arrow keys when the carousel has focus. Nothing moves on its own. The arrows are disabled at the first and last image. When every image fits (for example 2 images on desktop), the arrows and counter are hidden. Otherwise a "1 / 5" counter shows the position.
- AC-4: Clicking a carousel image, or pressing Enter on it, opens an enlarged view over the page. The image shows whole, as large as the screen allows, with its caption. Arrows and the left and right keys move through that carousel's images, with a "3 / 5" counter. Esc, the close button or a click outside the image closes it. The strip then shows the image last viewed and focus goes to it (the image that opened the view, if the reader didn't move), and the page behind doesn't scroll while it's open. The enlarged image is never shown wider than its own file.
- AC-5: Screen readers hear the carousel as a carousel, each image as "slide N of M", and the enlarged view as a dialog named after the image's alt text. With reduced motion turned on, slides jump without animating.
- AC-6: An image uploaded into a carousel has its location and camera data removed, the same as an image block.
- AC-7: All checks pass in the root and `studio/`, and the tests fail when the carousel or the enlarged view is removed.

### How to check

- Root: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- `studio/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run schema:validate`, and `npm run typegen` (commit the result).
- Browser, against `staging`: a post and a project titled `CAROUSEL test …`. One has a 5-image carousel mixing a phone screenshot and landscape photos, the other a 2-image carousel. Check both at 1440px and 390px wide, including the enlarged view. Put before and after screenshots in the PR.

### Out of scope

- Videos or YouTube in carousels. (Videos were added later: see "Videos in carousels (CAROUSELVIDEO)" below.)
- Autoplay.
- Zooming or panning inside the enlarged view.
- Enlarging images outside carousels.
- Carousels in hero media or other rich text.
- Moving existing runs of images into carousels.

>>> Agent notes

- Blocked by: None.
- Source: the session where Josh made the decisions above (2026-12-19).
- Studio:
  - Add a `carousel` object in `studio/schemaTypes/objects/`. Its images use the same alt field, `PRIVATE_IMAGE_OPTIONS`, `ImagePrivacyInput` and `privateImageValidation` as `imageBlock` (`image-block.ts`).
  - Add a post body type (`blockContent`'s members plus `carousel`) and use it in `bodyField()` in `studio/schemaTypes/shared/post-fields.ts`. `blockContent` itself stays as it is.
  - The Studio preview shows the first image and "Carousel: N images".
- Privacy:
  - `IMAGE_VALUES` in `studio/functions/image-privacy/trigger.ts` only reads images placed directly in a body. Extend it to also cover `body[_type == "carousel"].images[]` for `blogPost` and `project`, with tests.
  - Don't deploy the Function; the Sanity deploy workflow deploys it after Josh merges.
- Site:
  - Install `embla-carousel-react`. Add shadcn's Base UI carousel and dialog with `npx shadcn add carousel dialog` (`components.json` style is `base-nova`).
  - Wrap both in design-system components in `components/design-system/media/`: site colors and square corners (`tokens.css`), and `PixelIcon` instead of Lucide icons.
    - Close uses the existing `x` icon.
    - Next uses `chevron-right`.
    - There is no `chevron-left` yet: draw it by hand following `docs/design-system/pixel-icons.md`.
  - Render the carousel in `components/design-system/content/RichText.tsx`.
  - Images per view are the smaller of the column rule in AC-2 and the number of images.
  - Frame height is the tallest image at the slide width, capped at `PORTRAIT_MEDIA_MAX_HEIGHT` (700px) when any image is portrait, else `FULL_MEDIA_MAX_HEIGHT` (550px). Both are in `components/design-system/content/mediaHeight.ts`.
  - The enlarged image loads from the Sanity image CDN sized to the screen, not the original upload. Closing it leaves the carousel showing the image the reader last viewed there.
  - Docs: add a component `.prompt.md` in `docs/design-system/components/` and update `docs/design-system/readme.md`.
- Queries: check whether `portableTextItemProjection` in `sanity/lib/queries.ts` passes carousel images through. Run typegen.
- Repo rules (AGENTS.md):
  - Write to the `staging` dataset only; never write to `production`.
  - No AI-attribution lines in commits or the PR.
  - Don't merge; Josh merges.
  - Before and after screenshots of every change.

>>>

## Videos in carousels (CAROUSELVIDEO)

Branch `cjoshmartin/carousel-videos`. Staging test documents are titled `CAROUSELVIDEO test …`.

Decisions by Josh, 2026-12-29: carousel videos go through the same MP4 conversion as video blocks; in the strip they play muted and looping, only while in view; clicking one opens it large with the player's controls; a video has a caption only (no alt text or description).

- CV-1: A carousel holds images and videos in any order (Studio: "Images and videos"). Videos count toward the 2 items it needs. A carousel video has the same upload, conversion and caption fields as a body video, without Layout. A video whose conversion failed blocks publishing, as in the body. The Studio preview counts both ("Carousel: 2 images, 1 video").
- CV-2: The MP4 converter Function (`studio/functions/video-to-mp4`) and the Studio's conversion watcher also convert videos inside carousels, patching them at `body[_key=="…"].images[_key=="…"]` and leaving the carousel's images alone.
- CV-3: The site plays only a carousel video's converted MP4 (`convertedVideoUrl` in `sanity/lib/queries.ts`). `original` is never queried. A video still converting, or whose conversion failed, is left out of the carousel.
- CV-4: In the strip, a video fills its frame whole (`object-fit: contain`), muted, looping and inline, and plays only while at least half of it is on screen. It has no `autoplay`, so it loads only its metadata until it is in view. Its slide button is named after its caption ("Video N of M" without one).
- CV-5: Clicking a video, or pressing Enter on it, opens it in the enlarged view with the player's controls, muted to start, as large as the screen allows. Closing the view removes the video, so it stops.
- Limit: a video's size isn't stored, so the frame takes the tallest image's size until the video's metadata loads, then grows if the video is taller.

