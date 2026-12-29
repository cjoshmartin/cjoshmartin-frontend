# Video thumbnails in the Studio

ID: VIDEOTHUMBS (no Linear ticket). Branch `cjoshmartin/video-thumbnails`. PR title starts with `VIDEOTHUMBS:`. Staging test documents are titled `VIDEOTHUMBS test …`.

Decisions by Josh, 2026-12-29:
- Thumbnails are stored poster images, not drawn live in the Studio.
- The picker lists converted MP4s only.
- The picker is offered for both body and carousel videos.
- Added to PR #58: a carousel with only videos shows its first converted video's poster in the body editor.

### What are we building?

Today a video block in the body editor is a play icon and a file name. Picking an uploaded video opens Sanity's file list: originals and MP4s mixed, many named by hash, with no pictures. After this, every converted video has a poster (a still frame). The body editor shows it, placed and sized like the site shows the video. Carousel items show it too. "Select" on a video opens a "Converted videos" picker with posters.

### Why?

Finding the right video, and seeing at a glance which video a block holds, is hard from file names alone.

### Done when

- VT-1: Every MP4 the converter makes gets a poster: a JPEG frame from its first seconds (not a black first frame), at most 960px on its longer side, without metadata. It is linked from the MP4's asset document, so every block that uses the MP4 shares it.
- VT-2: MP4s converted before this change get posters too. A migration asks for them, and merging runs it on `staging`, then `production`.
- VT-3: In the body editor, a converted video shows its poster on the side and at the width the site gives the video, with a play mark, its status, layout and caption. While a video converts, or until its poster exists, the block shows the play icon as before. The poster appears without a reload.
- VT-4: Carousel videos, and video blocks in lists, show the poster as their preview picture. A carousel in the body editor ("Carousel: 3 videos") with no image shows its first converted video's poster; one with an image keeps showing that image.
- VT-5: "Select" on a video's file field opens "Converted videos": only MP4s made with the current settings, newest first. Each shows its poster, file name, size and the pages that use it, with a search by file name or page title. Picking one puts it in the block, and the converter uses it as it is, without converting it again. "Upload" works as before. Other file fields (STL models, PDF links) keep Sanity's own list.
- VT-6: All checks pass in the root, `studio/` and the Functions. The new tests fail when the change is reverted.

### Out of scope

- Using the poster on the site (for example as the `<video poster>`, or to size carousel frames before a video loads).
- Choosing a different frame for a poster by hand.

>>> Agent notes

- The `video-poster` Function triggers on asset documents (`sanity.fileAsset`), like upload-privacy. Its filter: a converted MP4 whose settings are recorded, without a `videoPoster` done for the current `POSTER_VERSION`. Each run claims the asset first, guarded by its revision.
- Poster images use `source.name` "video-poster". upload-privacy leaves them alone. All image uploads go through `uploadAsset` (`studio/functions/privacy/upload.ts`).
- Don't set `options.sources` on the video file field. It replaces Sanity's own source, and "Upload" goes with it. Instead, `form.file.assetSources` in `sanity.config.ts` wraps Sanity's source, so that "Select" on fields with `accept: VIDEO_FILE_ACCEPT` opens the picker.
- A carousel's preview `select` can't follow an item's file to the MP4's asset document (a path under `images` turns `images` into a plain object, see `carousel.ts`). So its `prepare` returns a media component that loads the poster, one per MP4 so it stays mounted.
- Don't deploy the Function; the deploy workflow deploys it after Josh merges. Then it runs the migration, staging first.

>>>
