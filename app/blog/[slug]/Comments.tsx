'use client'

import Giscus from "@giscus/react";

/**
 * Giscus stores each page's comments as a GitHub Discussion in this public repo, in its
 * Announcements category (only the repo owner and giscus can start discussions there). The ids
 * come from https://giscus.app, or GitHub's GraphQL API: repository.id and discussionCategories.
 */
export const GISCUS_CONFIG = {
    repo: "cjoshmartin/blog-comments",
    repoId: "R_kgDOWOZhhQ",
    category: "Announcements",
    categoryId: "DIC_kwDOWOZhhc4DNJJD",
} as const;

interface CommentsProps {
    /** The route the page lives under: blog posts at /blog/<slug>, projects at /projects/<slug>. */
    section: 'blog' | 'projects'
    slug: string
}

/**
 * The discussion term for a page: its path without the leading slash, for example "blog/my-post".
 * Built from the route rather than read from location.pathname (giscus' "pathname" mapping), so
 * /blog/my-post and /blog/my-post/ (the site doesn't redirect trailing slashes) share one thread.
 */
export function commentsTerm(section: CommentsProps['section'], slug: string): string {
    return `${section}/${slug}`
}

export default function Comments({section, slug}: CommentsProps){
    // return <div />;

    return (
        // Giscus' frame has no top padding: without this, its reactions row touches the content above.
        <section aria-label="Comments" style={{ marginTop: "2rem" }}>
          <Giscus
            {...GISCUS_CONFIG}
            mapping="specific"
            term={commentsTerm(section, slug)}
            // Match the discussion title exactly (by hash), not by GitHub's fuzzy search.
            strict="1"
            reactionsEnabled="1"
            emitMetadata="0"
            inputPosition="top"
            theme="transparent_dark"
            lang="en"
            loading="lazy"
          />
        </section>
    )
}
