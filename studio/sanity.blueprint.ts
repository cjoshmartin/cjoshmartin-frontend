/**
 * Sanity Blueprint: infrastructure deployed with `npx sanity@latest blueprints deploy`
 * (run from this directory; `blueprints plan` first to preview).
 *
 * The project and Stack ids are set here rather than only in the gitignored
 * .sanity/blueprint.config.json, so plan and deploy work from any checkout. They are not
 * secrets. SANITY_PROJECT_ID / SANITY_BLUEPRINT_STACK_ID or CLI flags still take precedence.
 */
import {defineBlueprint, defineDocumentFunction} from '@sanity/blueprints'

import {
  TESTIMONIAL_ASCII_ART_FILTER,
  TESTIMONIAL_ASCII_ART_PROJECTION,
} from './functions/testimonial-ascii-art/trigger'
import {
  FUNCTION_TIMEOUT_SECONDS as IMAGE_PRIVACY_TIMEOUT_SECONDS,
  IMAGE_PRIVACY_FILTER,
  IMAGE_PRIVACY_PROJECTION,
} from './functions/image-privacy/trigger'
import {
  FUNCTION_TIMEOUT_SECONDS as VIDEO_TO_MP4_TIMEOUT_SECONDS,
  VIDEO_TO_MP4_FILTER,
  VIDEO_TO_MP4_PROJECTION,
} from './functions/video-to-mp4/trigger'
import {
  FUNCTION_TIMEOUT_SECONDS as VIDEO_POSTER_TIMEOUT_SECONDS,
  VIDEO_POSTER_FILTER,
  VIDEO_POSTER_PROJECTION,
} from './functions/video-poster/trigger'
import {
  FUNCTION_TIMEOUT_SECONDS as UPLOAD_PRIVACY_TIMEOUT_SECONDS,
  UPLOAD_PRIVACY_FILTER,
  UPLOAD_PRIVACY_PROJECTION,
} from './functions/upload-privacy/trigger'

export default defineBlueprint({
  projectId: 'j3vdh6ti',
  // Stack "cjoshmartin-functions", created with `blueprints init --stack-name cjoshmartin-functions`.
  stackId: 'ST-jc4gwa3c4t',
  resources: [
    defineDocumentFunction({
      name: 'testimonial-ascii-art',
      displayName: 'Testimonial ASCII art',
      // Code and its own package.json live in functions/testimonial-ascii-art (the default src).
      // Fetching and decoding a full-size PNG of a large photo takes a few seconds.
      timeout: 60,
      memory: 1,
      event: {
        on: ['create', 'update'],
        // Only testimonials in production or staging whose asciiArt/asciiArtSource are out of
        // date with image.asset; see functions/testimonial-ascii-art/trigger.ts.
        filter: TESTIMONIAL_ASCII_ART_FILTER,
        projection: TESTIMONIAL_ASCII_ART_PROJECTION,
        // Also regenerate on drafts, so the Studio and the Presentation preview show the new art
        // before publishing. Published documents are always handled too: publishing is an update
        // of the published document, and if its art is stale the filter matches it.
        includeDrafts: true,
      },
    }),
    defineDocumentFunction({
      name: 'video-to-mp4',
      displayName: 'Video to MP4',
      // Code, its own package.json (ffmpeg-static pinned) and tests live in functions/video-to-mp4.
      // It also keeps each upload's original as a copy without location and personal metadata
      // (functions/privacy/isobmff-video.ts in place, video-strip.ts otherwise) and deletes the
      // unstripped upload, whatever the conversion's outcome.
      // DEPLOY WITH npm_config_platform=linux npm_config_arch=arm64 in the environment, or the
      // deploy bundles this machine's ffmpeg and every conversion fails its binary check (see
      // functions/video-to-mp4/README.md).
      // Sizing from docs/sanity-migration/reports/video-spike.md: the work is CPU-bound and CPU
      // grows with memory, so 10 GB costs about the same GB-seconds as 4 GB and is 2.5x faster
      // (worst case 54 s). The timeout is the maximum; ffmpeg is stopped 60 s before it.
      memory: 10,
      timeout: VIDEO_TO_MP4_TIMEOUT_SECONDS,
      runtime: 'nodejs24.x',
      event: {
        on: ['create', 'update'],
        // Only documents in production or staging with a video block whose upload is not yet
        // converted and not already being converted or failed; see functions/video-to-mp4/trigger.ts.
        filter: VIDEO_TO_MP4_FILTER,
        projection: VIDEO_TO_MP4_PROJECTION,
        // Drafts too, so a video is converted while the editor is still writing. A draft published
        // mid-conversion gets its result in the published document (no second conversion).
        includeDrafts: true,
        // Release versions too (Content Releases and Scheduled Drafts), so a video added in a
        // release is stripped and converted before the release is published. Versions in a
        // locked (scheduled) release are left alone; see orchestrator.ts.
        includeAllVersions: true,
      },
    }),
    defineDocumentFunction({
      name: 'image-privacy',
      displayName: 'Image privacy',
      // Code, its own package.json and tests live in functions/image-privacy; the stripper is
      // functions/privacy/image-strip.ts (pure TypeScript, no binaries).
      // Images are processed in memory: 2 GB holds a large TIFF several times over.
      memory: 2,
      timeout: IMAGE_PRIVACY_TIMEOUT_SECONDS,
      runtime: 'nodejs24.x',
      event: {
        on: ['create', 'update'],
        // Only documents in production or staging with an image whose asset was never checked,
        // was checked by another stripper version, is replaced by a stripped copy, or has a stale
        // or due retry; see functions/image-privacy/trigger.ts. The filter follows asset->.
        filter: IMAGE_PRIVACY_FILTER,
        projection: IMAGE_PRIVACY_PROJECTION,
        // Drafts too, so an image is stripped as soon as the editor adds it. A draft published
        // mid-way is fixed in the published document by the same run (or the next event).
        includeDrafts: true,
        // Release versions too, so an image added in a release is stripped before it is published.
        includeAllVersions: true,
      },
    }),
    defineDocumentFunction({
      name: 'upload-privacy',
      displayName: 'Upload privacy',
      // Code, its own package.json (ffmpeg-static pinned, like video-to-mp4) and tests live in
      // functions/upload-privacy. Strips uploads no document uses (which the two Functions above
      // never see) and deletes the unstripped upload; sweeps such leftovers on every upload and
      // every deleted document. See functions/upload-privacy/trigger.ts.
      // DEPLOY WITH npm_config_platform=linux npm_config_arch=arm64, as for video-to-mp4.
      // Images are processed in memory and videos edited in /tmp: 2 GB holds a large image
      // several times over. A run waits up to a minute for a new upload to be used first.
      memory: 2,
      timeout: UPLOAD_PRIVACY_TIMEOUT_SECONDS,
      runtime: 'nodejs24.x',
      event: {
        on: ['create', 'delete'],
        // New image and file assets in production or staging that no Function or the migration
        // made, and the deletion of any content document (a publish, a discarded draft, an
        // archived or published release's versions).
        filter: UPLOAD_PRIVACY_FILTER,
        projection: UPLOAD_PRIVACY_PROJECTION,
        includeDrafts: true,
        includeAllVersions: true,
      },
    }),
    defineDocumentFunction({
      name: 'video-poster',
      displayName: 'Video poster',
      // Code, its own package.json (ffmpeg-static pinned, like video-to-mp4) and tests live in
      // functions/video-poster. Gives every MP4 the converter makes a poster (a JPEG of one of its
      // first frames), linked from the MP4's asset document; the Studio shows it as the thumbnail.
      // DEPLOY WITH npm_config_platform=linux npm_config_arch=arm64, as for video-to-mp4.
      // It reads a couple of seconds of the MP4 and writes one small JPEG.
      memory: 1,
      timeout: VIDEO_POSTER_TIMEOUT_SECONDS,
      runtime: 'nodejs24.x',
      event: {
        on: ['create', 'update'],
        // Only converted MP4 asset documents in production or staging without a current poster;
        // see functions/video-poster/trigger.ts. Asset documents have no drafts or versions.
        filter: VIDEO_POSTER_FILTER,
        projection: VIDEO_POSTER_PROJECTION,
      },
    }),
  ],
})
