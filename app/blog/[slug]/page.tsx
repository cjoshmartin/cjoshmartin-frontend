import styles from './blogpost.module.css'
import moment from "moment"
import Comments from "./Comments"
import { Metadata } from "next"
import { notFound } from 'next/navigation'
import { stegaClean } from '@sanity/client/stega'
import HeaderGenerator from '@/app/components/HeaderGenerator'
import PortableTextBody from '@/app/components/PortableTextBody/PortableTextBody'
import { minutesLabel } from '@/components/design-system/cards/readTime'
import { RecommendedPostCard } from '@/components/design-system/cards/RecommendedPostCard'
import { AuthorBio } from '@/components/design-system/content/AuthorBio'
import { PageTitle } from '@/components/design-system/content/PageTitle'
import { PostMeta } from '@/components/design-system/content/PostMeta'
import { Banner } from '@/components/design-system/feedback/Banner'
import { TableOfContents } from '@/components/design-system/navigation/TableOfContents'
import { getHeadings, readingMinutes, readingSourceFromBody } from '@/lib/portableText'
import { sanityFetch } from '@/sanity/lib/live'
import { BLOG_POST_QUERY, BLOG_POST_SEO_QUERY, RECOMMENDED_POSTS_QUERY } from '@/sanity/lib/queries'
import { hasAsset, imageUrl, ogImage, structuredDataImageUrls } from '@/sanity/lib/image'
import { documentPath, documentSection, documentTitle, pageMetadata, text } from '@/lib/seo'
import { articleJsonLd, personName } from '@/lib/structuredData'
import { getSiteSettings } from '@/sanity/lib/siteSettings'
import JsonLd from '@/app/components/JsonLd'

/** Widest rendition of the author photo (shown at 300px). */
const AUTHOR_IMAGE_WIDTH = 800

/** Widest rendition of a recommended post's image (shown at most 400px wide). */
const POST_IMAGE_WIDTH = 960

type Props = {
  params: Promise<{
    slug: string;
  }>;
}

/** The post's SEO fields and what they fall back to, without Visual Editing markers. */
async function getPostSeo(slug: string) {
  const [{ data: content }, { site, owner }] = await Promise.all([
    sanityFetch({
      query: BLOG_POST_SEO_QUERY,
      params: { slug },
      stega: false,
    }),
    getSiteSettings(),
  ])
  if (!content) {
    return null
  }

  return {
    site,
    content,
    title: text(content.seo?.title) ?? text(content.title) ?? '',
    // The SEO description, falling back to the intro (never the SEO title).
    description: text(content.seo?.description) ?? content.intro,
    // The SEO image, then the first hero image, then the content image (else the site's default).
    image: [content.seo?.image, content.heroImage, content.contentImage].find(hasAsset),
    // The post's author, else the home page's author.
    author: content.author ?? owner,
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const seo = await getPostSeo(params.slug)

  if (!seo) {
    notFound()
  }

  const { site, content, title, description, image, author } = seo
  const authorName = personName(author)

  return {
    ...pageMetadata(site, {
      path: documentPath('blogPost', params.slug),
      title: documentTitle(site, 'blogPost', title),
      shareTitle: title,
      description,
      image: image ? ogImage(image) : undefined,
      type: 'article',
      publishedTime: content.date,
      modifiedTime: content._updatedAt,
      section: documentSection(site, 'blogPost'),
      // Unlisted posts stay reachable by their URL but out of search results.
      noIndex: content.isUnlisted === true,
    }),
    authors: authorName ? [{ name: authorName }] : undefined,
    publisher: "cjoshmartin.com",
  };
}


/** The 3 newest listed blog posts other than the current one. */
async function getRecommendedPosts(slug: string){
  const { data } = await sanityFetch({
    query: RECOMMENDED_POSTS_QUERY,
    params: { slug },
  })
  return data
}

export default async function Page(props: Props) {
  const params = await props.params;
  const [{ data: post }, seo, recommendedPosts] = await Promise.all([
    sanityFetch({
      query: BLOG_POST_QUERY,
      params: { slug: params.slug },
    }),
    getPostSeo(params.slug),
    getRecommendedPosts(params.slug),
  ])

  if (!post) {
    notFound()
  }

  const { title, body, date, author, heroMedia, contentImage, isUnlisted } = post;

  // The outline and the rendered headings use the same ids (lib/portableText.ts).
  const content = getHeadings(body);
  return (
    <div
    className={styles.outerContainer}
    >
      {seo && (
        <JsonLd
          data={articleJsonLd(seo.site, {
            type: 'BlogPosting',
            path: documentPath('blogPost', params.slug),
            headline: seo.title,
            description: seo.description,
            images: seo.image ? structuredDataImageUrls(seo.image) : [],
            datePublished: seo.content.date,
            dateModified: seo.content._updatedAt,
            section: documentSection(seo.site, 'blogPost'),
            author: seo.author,
          })}
        />
      )}
      {/* generate clickaable links that jump to headers in this blog post */}
      {content.length > 0 && (
        <div className={styles.outlineContainer}>
          <TableOfContents headings={content} />
        </div>
      )}
      <div className={`${styles.container} ${content.length > 0 ? styles.withOutline : ''}`}>
        {isUnlisted && <Banner />}
        <HeaderGenerator
          className={styles.headerImage}
          heroMedia={heroMedia}
          contentImage={contentImage}
        />
        <div className={styles.contentArea}>
          <div className={styles.title}>
            <PageTitle>{title}</PageTitle>
          </div>
          <PostMeta
            items={[
              moment(stegaClean(date) ?? undefined).format("MMMM DD, YYYY"),
              `read in ${minutesLabel(readingMinutes(readingSourceFromBody(body)))}`,
            ]}
          />
          <div className={styles.content}>
            <PortableTextBody value={body} />
          </div>
          <hr
            style={{
              marginTop: "2rem",
              marginBottom: "1rem",
            }}
          />
          {author && (
            <AuthorBio
              name={[author.firstName, author.lastName].filter(Boolean).join(' ')}
              jobTitle={author.jobTitle ?? ''}
              email={stegaClean(author.email) ?? undefined}
              location={author.location ?? undefined}
              bio={
                <div className={styles.authorBio}>
                  <PortableTextBody value={author.bio} />
                </div>
              }
              image={hasAsset(author.image) ? imageUrl(author.image, AUTHOR_IMAGE_WIDTH) : undefined}
              imageAlt={stegaClean(author.image?.alt) ?? undefined}
            />
          )}
          <hr
            style={{
              marginTop: "2rem",
              marginBottom: "1rem",
            }}
          />
          <div className={styles.recommendedPosts}>
            {recommendedPosts.map((recommended) => (
              <RecommendedPostCard
                key={recommended._id}
                href={`/blog/${recommended.slug}`}
                title={recommended.title ?? ''}
                minutes={readingMinutes({ text: recommended.readingText, codeTexts: recommended.codeTexts })}
                intro={(recommended.intro ?? "").trim()}
                image={hasAsset(recommended.heroImage) ? imageUrl(recommended.heroImage, POST_IMAGE_WIDTH) : undefined}
              />
            ))}
          </div>
          <Comments
            section="blog"
            slug={params.slug}
          />
        </div>
      </div>
    </div>
  );
}

/*

*/
