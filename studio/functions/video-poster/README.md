# video-poster

Sanity Function that gives every MP4 the video-to-mp4 Function makes a poster: a still frame saved
as a JPEG image asset and linked from the MP4's asset document in `videoPoster` (VIDEOTHUMBS,
[`docs/video-thumbnails-spec.md`](../../../docs/video-thumbnails-spec.md)). The Studio shows it as
the video's thumbnail in the body editor, in carousels and in the "Converted videos" picker.

| File | What it does |
|---|---|
| `trigger.ts` | When it runs: a converted MP4's asset document (`source.name` "video-to-mp4", settings recorded) without a poster for the current `POSTER_VERSION`, not being made now. The Blueprint filter and `needsPoster` are the same rule. |
| `orchestrator.ts` | One run: claim the asset (`processing`, revision-guarded), make the poster, record `ready` or `failed` while the claim is still this run's. |
| `poster.ts` | The ffmpeg arguments: `thumbnail=60` (the most representative of the first 60 frames, so not a black first frame), fit in 960px, JPEG without metadata. |
| `sanity.ts` | The asset store, and the maker: ffmpeg reads the MP4 through video-to-mp4's range proxy (the static ffmpeg can't resolve host names in the Function; only the start of the file is read), and the JPEG is uploaded through `uploadAsset` with source "video-poster" and only `lqip` extracted. |
| `index.ts` | The handler. `sanity functions test` only reports what a run would do. |

- **Deploy** like video-to-mp4: with `npm_config_platform=linux npm_config_arch=arm64` (the deploy
  workflow does this, and checks the bundled ffmpeg).
- **Backfill:** `studio/migrations/2026-12-29-video-posters` sets `videoPoster` to `requested` on
  every converted MP4 without a current poster; each of those updates starts a run.
- **Redo every poster** (for example after changing `poster.ts`): bump `POSTER_VERSION` in
  `trigger.ts`, and add a migration like the one above.
- **A failed poster** stays failed for its version; the Studio then shows the play icon. Setting
  `videoPoster.status` to `requested` retries it.
- **Privacy:** the upload-privacy Function leaves posters alone (`OWN_SOURCE_NAMES`): they are
  frames of the converted MP4, written by ffmpeg with `-map_metadata -1`, uploaded without EXIF or
  location extraction.

Checks: `npm test` (the trigger rule against the Blueprint filter, a run against an in-memory
store, the ffmpeg arguments), `npm run test:ffmpeg` (the real ffmpeg on a generated video that
starts black, served over HTTP like the CDN), `npm run typecheck`.
