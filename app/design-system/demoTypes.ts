import type { RichTextProps } from '@/components/design-system/content/RichText'

/*
 * The live content of the /design-system demos, prepared on the server (demoData.ts) from
 * DESIGN_SYSTEM_QUERY. Each field is null, or empty, when Sanity has no matching published
 * document; the demo then shows a one-line note instead.
 */

export interface DemoImage {
  /** Sanity CDN URL. The components load it through the site's own image optimizer. */
  url: string
  alt: string
}

/** The Sanity document a demo shows, for its label. */
export interface DemoSource {
  title: string
  href: string
}

export interface PostDemo {
  source: DemoSource
  title: string
  minutes: number
  /** "MMMM DD, YYYY", like the blog. */
  date: string
  intro: string
  image?: DemoImage
}

export interface OutlineDemo {
  source: DemoSource
  headings: { id: string; title: string; level: number }[]
  /** A few blocks of the body, from its first heading. */
  blocks: RichTextProps['value']
}

export interface CodeDemo {
  source: DemoSource
  code: string
  language?: string
}

/**
 * No `scale`: the stlModel block's scale field is a leftover the site's own viewer ignores.
 * ModelViewer applies a scale after fitting the model, so Sanity's 30 blows it up past the screen.
 */
export interface ModelDemo {
  source: DemoSource
  url: string
  name: string
}

export interface VideoDemo {
  source: DemoSource
  url: string
}

export interface ProjectDemo {
  source: DemoSource
  href: string
  title: string
  kind: 'client' | 'personal'
  /** No case study: the card links to the project's website. */
  external: boolean
  minutes: number
  client?: string
  mediums: string[]
  technologies: string[]
  intro: string
  image?: DemoImage
}

export interface WrapDemo {
  source: DemoSource
  /** A few paragraphs of the body, as plain text. */
  text: string
  /** Full-width layout: the first paragraph, above the media… */
  textBefore: string
  /** …and the next ones, below it. */
  textAfter: string
  image?: DemoImage
}

export interface ServiceDemo {
  source: DemoSource
  title: string
  description: string
  href?: string
  linkText?: string
  image?: DemoImage
}

export interface AuthorDemo {
  source: DemoSource
  firstName: string
  lastName: string
  jobTitle: string
  location: string
  email?: string
  github?: string
  image?: DemoImage
  /** The person's bio, shown after a blog post. */
  bio: string
  /** The home page's "Who Am I?" bio. */
  homeBio: string
}

export interface TestimonialDemo {
  source: DemoSource
  firstName: string
  lastName: string
  jobTitle: string
  relationship: string
  link?: string
  body: string
  image: DemoImage
}

export interface DemoData {
  post: PostDemo | null
  outline: OutlineDemo | null
  code: CodeDemo | null
  model: ModelDemo | null
  video: VideoDemo | null
  clientProject: ProjectDemo | null
  personalProject: ProjectDemo | null
  /** The three newest projects. */
  tiles: ProjectDemo[]
  wrap: WrapDemo | null
  service: ServiceDemo | null
  author: AuthorDemo | null
  testimonial: TestimonialDemo | null
  /** Tag title → number of projects using it; only tags used at least once. */
  mediums: Record<string, number>
  technologies: Record<string, number>
}
