import type {Path} from 'sanity'

/**
 * True when a field at `path` belongs to an image that only goes into link previews, where the site
 * uses no caption: the image of an SEO field (`seo.image`), and every image in Site settings (the
 * default social image and the SEO images of its Pages). `imageWithAlt` hides its caption there.
 */
export function isLinkPreviewImageField(path: Path, documentType: unknown): boolean {
  if (documentType === 'siteSettings') return true
  const [parentField, imageField] = path.slice(-3, -1)
  return parentField === 'seo' && imageField === 'image'
}
