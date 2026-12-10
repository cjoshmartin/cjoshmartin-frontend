import { Metadata } from "next";
import moment from "moment";
import { stegaClean } from "@sanity/client/stega";
import styles from './blog.module.css'
import { PostCard } from "@/components/design-system/cards/PostCard";
import { PageTitle } from "@/components/design-system/content/PageTitle";
import { readingMinutes } from "@/lib/portableText";
import { sanityFetch } from "@/sanity/lib/live";
import { hasAsset, imageUrl } from "@/sanity/lib/image";
import { BLOG_LIST_QUERY } from "@/sanity/lib/queries";
import { staticPageMetadata } from "@/sanity/lib/siteSettings";

/** Widest rendition of a post's list image (shown at most 480px wide). */
const POST_IMAGE_WIDTH = 960

/** Every listed (not unlisted) blog post, newest first. */
async function getBlogPosts(){
    const { data } = await sanityFetch({ query: BLOG_LIST_QUERY })
    return data
}



// The title and description are edited in Sanity, in Site settings (Pages).
export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata('blogPage')
}

export default async function Blog(){
    const blogPosts = await getBlogPosts();

    return (
      <div className={styles.container}>
        <PageTitle>Blog</PageTitle>
        {blogPosts.map((post) => (
          <PostCard
            key={post._id}
            href={`/blog/${post.slug}`}
            title={post.title ?? ''}
            minutes={readingMinutes({ text: post.readingText, codeTexts: post.codeTexts })}
            date={moment(stegaClean(post.date) ?? undefined).format("MMMM DD, YYYY")}
            intro={post.intro ?? ''}
            image={hasAsset(post.heroImage) ? imageUrl(post.heroImage, POST_IMAGE_WIDTH) : undefined}
            imageAlt={stegaClean(post.heroImage?.alt) ?? undefined}
          />
        ))}
      </div>
    );
}
