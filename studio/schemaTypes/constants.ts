/**
 * Stored codes and option lists shared by several schema types.
 *
 * The stored values (DEV/MAK, CLI/PER) are the codes Wagtail used. They are kept as-is so that
 * existing URLs such as /projects?project_type=PER keep working. Only the titles shown in the
 * Studio are human-readable.
 */

export const AUDIENCE_OPTIONS = [
  {title: 'Developer', value: 'DEV'},
  {title: 'Maker', value: 'MAK'},
] as const

export type Audience = (typeof AUDIENCE_OPTIONS)[number]['value']

/** Wagtail's default for `project_audience` and `audience`. */
export const DEFAULT_AUDIENCE: Audience = 'DEV'

export const PROJECT_TYPE_OPTIONS = [
  {title: 'Client', value: 'CLI'},
  {title: 'Personal', value: 'PER'},
] as const

export type ProjectType = (typeof PROJECT_TYPE_OPTIONS)[number]['value']

/** Wagtail's default for `project_type`. */
export const DEFAULT_PROJECT_TYPE: ProjectType = 'CLI'

export const IMAGE_LAYOUT_OPTIONS = [
  {title: 'Full width', value: 'fullwidth'},
  {title: 'Left', value: 'left'},
  {title: 'Right', value: 'right'},
] as const

export type ImageLayout = (typeof IMAGE_LAYOUT_OPTIONS)[number]['value']

/** New image and video blocks start beside the text, so the paragraphs after them wrap around them (MediaWrap). */
export const DEFAULT_IMAGE_LAYOUT: ImageLayout = 'left'

/**
 * Languages offered in code blocks. `value` is what gets stored and is the language name the
 * frontend passes to Prism (the same choices the Wagtail code block had). `mode` picks the
 * CodeMirror highlighter used inside the Studio when the stored name differs from the editor's
 * mode name. `cpp` has no built-in mode in @sanity/code-input; sanity.config.ts registers one.
 */
export const CODE_LANGUAGES = [
  {title: 'Python', value: 'python'},
  {title: 'JavaScript', value: 'javascript'},
  {title: 'JSON', value: 'json'},
  {title: 'CSS', value: 'css'},
  {title: 'Markup', value: 'markup', mode: 'html'},
  {title: 'HTML', value: 'html'},
  {title: 'Go', value: 'go', mode: 'golang'},
  {title: 'Bash', value: 'bash', mode: 'sh'},
  {title: 'YAML', value: 'yaml'},
  {title: 'C++', value: 'cpp'},
] as const

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]['value']

/** Wagtail's default code block language. */
export const DEFAULT_CODE_LANGUAGE: CodeLanguage = 'bash'

/** Document types an `internalLink` annotation can point at. */
export const INTERNAL_LINK_TYPES = ['blogPost', 'project', 'flexPage', 'homePage'] as const

/** Fixed `_id` of the home page singleton. */
export const HOME_PAGE_ID = 'homePage'

/** Fixed `_id` of the Site settings singleton. */
export const SITE_SETTINGS_ID = 'siteSettings'

/**
 * `video.conversion.status` values, written only by the MP4 converters (the video-to-mp4 Sanity
 * Function and the migration). See functions/video-to-mp4/settings.ts and the schema contract.
 */
export const VIDEO_CONVERSION_STATUSES = [
  {title: 'Pending', value: 'pending'},
  {title: 'Processing', value: 'processing'},
  {title: 'Ready', value: 'ready'},
  {title: 'Failed', value: 'failed'},
] as const

export type VideoConversionStatus = (typeof VIDEO_CONVERSION_STATUSES)[number]['value']

/**
 * What a video block's file field accepts. The Studio's file sources (sanity.config.ts) open the
 * "Converted videos" picker for fields with exactly this value (VIDEOTHUMBS).
 */
export const VIDEO_FILE_ACCEPT = 'video/*'
