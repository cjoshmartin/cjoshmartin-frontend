/*
 * Same-origin image URLs for the canvas dither.
 *
 * cdn.sanity.io answers a cross-origin (CORS) request only from the origins in the Sanity
 * project's CORS list (the site, Vercel previews, localhost:3000). From any other origin, such as
 * a dev server on another port, it refuses the request, the canvas can't read the pixels, and
 * DitheredImage falls back to the plain photo. Next's image optimizer (/_next/image) fetches the
 * same image on the server and serves it from the site's own origin, so the canvas can always
 * read it, whatever the origin. next.config.ts `images.remotePatterns` allows both hosts below; the width must be one
 * of the optimizer's allowed widths and the quality one of `images.qualities` (default [75]).
 */

/** Next 16's default allowed widths: `deviceSizes` (the larger ones are enough for a canvas source). */
const ALLOWED_WIDTHS = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];

/** The only quality Next 16 allows by default (`images.qualities`). */
const QUALITY = 75;

/** Hosts that next.config.ts `images.remotePatterns` lets the optimizer fetch. */
const OPTIMIZED_HOSTS = /^https:\/\/(cdn\.sanity\.io|images\.unsplash\.com)\//;

/**
 * `src` served through /_next/image at the smallest allowed width of at least `width` (3840 at
 * most), for Sanity and Unsplash images. Any other URL (relative, data:, other hosts) is
 * returned unchanged.
 */
export function sameOriginImageUrl(src: string, width = 1200): string {
  if (!OPTIMIZED_HOSTS.test(src)) return src;
  const w = ALLOWED_WIDTHS.find((allowed) => allowed >= width) ?? ALLOWED_WIDTHS[ALLOWED_WIDTHS.length - 1];
  return "/_next/image?url=" + encodeURIComponent(src) + "&w=" + w + "&q=" + QUALITY;
}
