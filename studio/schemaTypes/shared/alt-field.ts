import {defineField} from 'sanity'

import {looksLikeFileName} from './validation'

/**
 * `alt` field for image types. Missing alt text, or alt text that is a file name, is a warning, not
 * an error: content migrated from Wagtail does not always have it, and the image still renders.
 */
export function altField() {
  return defineField({
    name: 'alt',
    title: 'Alternative text',
    type: 'string',
    description: 'Describes the image for screen readers and search engines.',
    validation: (rule) =>
      rule
        .custom((alt, context) => {
          const parent = context.parent as {asset?: unknown} | undefined
          if (!parent?.asset) return true
          if (typeof alt !== 'string' || !alt.trim()) {
            return 'Add alternative text for accessibility and SEO'
          }
          return looksLikeFileName(alt)
            ? `"${alt.trim()}" looks like a file name. Describe what the image shows, for screen readers and search engines.`
            : true
        })
        .warning(),
  })
}
