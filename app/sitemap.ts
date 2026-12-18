import { MetadataRoute } from 'next'
import { sanityFetch } from '@/sanity/lib/live';
import { SITEMAP_QUERY } from '@/sanity/lib/queries';
import { testimonialPath } from '@/lib/seo';

const baseURL = "https://cjoshmartin.com"

/**
 * Sitemap order: the home page, then blog posts, then projects (each newest first), then testimonial
 * pages (by slug).
 */
const TYPE_ORDER: Record<string, number> = { homePage: 0, blogPost: 1, project: 2, testimonial: 3 }

/** Indexable pages that are not Sanity documents: the lists and the contact page. */
const STATIC_PATHS = ['/blog', '/projects', '/start-a-project']

/**
 * The home page, the blog and project lists, the contact page, every listed blog post and project,
 * and every testimonial page (REP-239; only testimonials with a slug have one). Unlisted pages and
 * flex pages are left out. `lastModified` is the document's last edit
 * in Sanity (the lists: their newest post's or project's).
 */
export default async function sitemap() :Promise<MetadataRoute.Sitemap> {
    const { data: pages } = await sanityFetch({
        query: SITEMAP_QUERY,
        perspective: 'published',
        stega: false,
    });

    const lastEdit = (type: string) =>
        pages
            .filter((page) => page._type === type)
            .map((page) => page._updatedAt)
            .sort()
            .at(-1);
    const lists: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
        url: `${baseURL}${path}`,
        lastModified:
            path === '/blog' ? lastEdit('blogPost') : path === '/projects' ? lastEdit('project') : undefined,
        changeFrequency: 'monthly',
    }));

    const documents = [...pages]
        .sort((a, b) => TYPE_ORDER[a._type] - TYPE_ORDER[b._type])
        .map((page): MetadataRoute.Sitemap[number] => {
            switch (page._type) {
                case 'homePage':
                    return {
                        url: `${baseURL}/`,
                        lastModified: page._updatedAt,
                        changeFrequency: 'weekly',
                    };
                case 'blogPost':
                    return {
                        url: `${baseURL}/blog/${page.slug}`,
                        lastModified: page._updatedAt,
                        changeFrequency: 'yearly',
                    };
                case 'project':
                    return {
                        url: `${baseURL}/projects/${page.slug}`,
                        lastModified: page._updatedAt,
                        changeFrequency: 'yearly',
                    };
                case 'testimonial':
                    return {
                        url: `${baseURL}${testimonialPath(page.slug ?? '')}`,
                        lastModified: page._updatedAt,
                        changeFrequency: 'yearly',
                    };
            }
        });

    // The home page first, then the lists, then the posts, projects and testimonials.
    return [...documents.slice(0, 1), ...lists, ...documents.slice(1)];
}
