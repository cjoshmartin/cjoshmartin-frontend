/**
 * Pure helpers used by schema validation rules. They have no Studio dependencies, so they also
 * run inside `sanity documents validate`.
 */

/** Lowercase words separated by single hyphens, the format every Wagtail slug already uses. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function validateSlugFormat(slug: {current?: string} | undefined): true | string {
  const current = slug?.current
  if (!current) return true
  return SLUG_PATTERN.test(current)
    ? true
    : 'Use lowercase letters, numbers and single hyphens only (for example "my-first-post")'
}

/**
 * True when alternative text looks like the image's file name instead of a description of it: it
 * ends in an image extension ("hero.jpg") or in a download's copy number ("Chicago react native
 * (1)"), starts like a camera or screenshot name ("IMG_1234", "DSC01234", "Screen_Shot_2022…"),
 * has six digits or more in a row ("000078110010 Large"), or is one word with underscores
 * ("Squid_Game_promotional_poster"), with hyphens ("simon-hero"), or with a number ("badge1").
 * A single plain word ("gun") cannot be told from a short description, so it passes.
 */
export function looksLikeFileName(alt: string): boolean {
  const value = alt.trim()
  if (!value) return false
  const oneWord = !/\s/.test(value)
  return (
    /\.(?:avif|gif|heic|heif|jpe?g|png|svg|tiff?|webp)$/i.test(value) ||
    / \(\d+\)$/.test(value) ||
    /^(?:img|dsc[fn]?|dcim|pxl|mvimg|screen[\s_-]?shot|untitled)[\s_-]*\d/i.test(value) ||
    /\d{6,}/.test(value) ||
    (oneWord &&
      (value.includes('_') ||
        /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+$/u.test(value) ||
        /^[a-z]+\d+$/.test(value)))
  )
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

/** Path prefixes on youtube.com whose next segment is the video id. */
const YOUTUBE_ID_PATH_PREFIXES = ['embed', 'live', 'shorts', 'v']

/**
 * Returns the 11-character YouTube video id from any of the URL shapes YouTube uses
 * (watch?v=, youtu.be/, /embed/, /live/, /shorts/, /v/), or null when the URL is not a
 * YouTube video URL.
 */
export function getYouTubeVideoId(value: string): string | null {
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  const host = url.hostname.toLowerCase()
  const segments = url.pathname.split('/').filter(Boolean)
  let id: string | null = null

  if (host === 'youtu.be') {
    id = segments[0] ?? null
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (segments[0] === 'watch') {
      id = url.searchParams.get('v')
    } else if (segments.length >= 2 && YOUTUBE_ID_PATH_PREFIXES.includes(segments[0])) {
      id = segments[1]
    }
  }

  return id && YOUTUBE_ID_PATTERN.test(id) ? id : null
}

export function validateYouTubeUrl(value: string | undefined): true | string {
  if (!value) return true
  return getYouTubeVideoId(value)
    ? true
    : 'Enter a YouTube video URL (youtube.com/watch?v=…, youtu.be/…, youtube.com/live/… or youtube.com/shorts/…)'
}

/** A site-relative path such as "/blog/old-slug" (no scheme, no host, no spaces). */
export function validateSitePath(value: string | undefined): true | string {
  if (!value) return true
  if (!value.startsWith('/')) return 'Must start with "/"'
  if (value.startsWith('//')) return 'Must be a path on this site, not a protocol-relative URL'
  if (/\s/.test(value)) return 'Must not contain spaces'
  return true
}

/** A site-relative path ("/projects") or an absolute http(s) URL ("https://example.com"). */
export function validatePathOrAbsoluteUrl(value: string | undefined): true | string {
  if (!value) return true
  if (value.startsWith('/')) return validateSitePath(value)
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return 'Enter a path starting with "/" or an absolute URL starting with https://'
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return 'Absolute URLs must use http or https'
  }
  return true
}

/**
 * Sanity file asset ids have the form `file-<sha1>-<extension>`, so the extension of the uploaded
 * file can be read from the reference without fetching the asset document.
 */
export function fileAssetExtension(assetRef: string): string | null {
  const match = /^file-[a-f0-9]+-([a-z0-9]+)$/i.exec(assetRef)
  return match ? match[1].toLowerCase() : null
}

/**
 * File links accept documents only (PDF). No Function strips file assets, and file assets are
 * served exactly as uploaded, so a photo or video attached as a file link would be public with its
 * location. Photos and videos have their own blocks, whose Functions remove it.
 */
export const FILE_LINK_EXTENSIONS = ['pdf'] as const

/** `options.accept` of the file link's file field. */
export const FILE_LINK_ACCEPT = '.pdf,application/pdf'

/** The validation message for a file link's asset, or null when it is a PDF. */
export function fileLinkProblem(assetRef: string | undefined): string | null {
  if (!assetRef) return 'Upload or select a file'
  const extension = fileAssetExtension(assetRef)
  if (extension && (FILE_LINK_EXTENSIONS as readonly string[]).includes(extension)) return null
  return `Only PDF documents can be linked as files (this file is ${extension ? `a .${extension}` : 'not a file asset'}). Put photos in an image block and videos in a video block: their location and camera data is removed there.`
}
