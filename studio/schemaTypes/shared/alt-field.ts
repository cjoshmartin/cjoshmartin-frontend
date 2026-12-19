import {defineField} from 'sanity'

import {looksLikeFileName} from './validation'

/**
 * `alt` field for image types. Missing alt text, or alt text that is a file name, is a warning, not
 * an error: content migrated from Wagtail does not always have it, and the image still renders.
 * With `required` (carousel images, which are all new content) it is an error, so it blocks
 * publishing.
 */
export function altField({required = false}: {required?: boolean} = {}) {
  return defineField({
    name: 'alt',
    title: 'Alternative text',
    type: 'string',
    // Only under an image: an empty image field shows just its upload box, as in the design.
    hidden: ({parent, value}) => !(parent as {asset?: unknown} | undefined)?.asset && !value,
    validation: (rule) => {
      const checked = rule.custom((alt, context) => {
        const parent = context.parent as {asset?: unknown} | undefined
        if (!parent?.asset) return true
        if (typeof alt !== 'string' || !alt.trim()) {
          return 'Add alternative text for accessibility and SEO'
        }
        return looksLikeFileName(alt)
          ? `"${alt.trim()}" looks like a file name. Describe what the image shows, for screen readers and search engines.`
          : true
      })
      return required ? checked.error() : checked.warning()
    },
  })
}
