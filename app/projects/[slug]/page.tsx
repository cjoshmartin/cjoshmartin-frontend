import styles from './projectPage.module.css';
import Testimonial from "@/app/components/Testimonial";
import { BackLink } from "@/components/design-system/navigation/BackLink";
import { PageTitle } from "@/components/design-system/content/PageTitle";
import { Tag } from "@/components/design-system/filters/Tag";
import { Metadata } from "next";
import { notFound } from 'next/navigation';
import Comments from "@/app/blog/[slug]/Comments";
import HeaderGenerator from "@/app/components/HeaderGenerator";
import { Banner } from '@/components/design-system/feedback/Banner';
import { RichText } from '@/components/design-system/content/RichText';
import { tagTitles } from '@/lib/projects';
import { filterHref } from '@/app/projects/__components/projectFilters';
import { toTestimonialViews } from '@/app/components/Testimonial/testimonialView';
import { sanityFetch } from '@/sanity/lib/live';
import { PROJECT_QUERY, PROJECT_SEO_QUERY } from '@/sanity/lib/queries';
import { hasAsset, ogImage, structuredDataImageUrls } from '@/sanity/lib/image';
import { documentPath, documentSection, documentTitle, pageMetadata, text } from '@/lib/seo';
import { articleJsonLd, personName } from '@/lib/structuredData';
import { getSiteSettings } from '@/sanity/lib/siteSettings';
import JsonLd from '@/app/components/JsonLd';

type Props = {
  params: Promise<{ slug: string }>
}

/** The project's SEO fields and what they fall back to, without Visual Editing markers. */
async function getProjectSeo(slug: string) {
  const [{ data: content }, { site, owner }] = await Promise.all([
    sanityFetch({
      query: PROJECT_SEO_QUERY,
      params: { slug },
      stega: false,
    }),
    getSiteSettings(),
  ]);
  if (!content) {
    return null;
  }

  return {
    site,
    content,
    title: text(content.seo?.title) ?? text(content.title) ?? '',
    // The SEO description, falling back to the intro (never the SEO title).
    description: text(content.seo?.description) ?? content.intro,
    // The SEO image, then the content image, then the preview image (else the site's default).
    image: [content.seo?.image, content.contentImage, content.previewImage].find(hasAsset),
    technologies: tagTitles(content.technologies),
    // The project's author, else the home page's author.
    author: content.author ?? owner,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const seo = await getProjectSeo(params.slug);

  if (!seo) {
    notFound();
  }

  const { site, content, title, description, image, technologies, author } = seo;
  const authorName = personName(author);

  return {
    ...pageMetadata(site, {
      path: documentPath('project', params.slug),
      title: documentTitle(site, 'project', title),
      shareTitle: title,
      description,
      image: image ? ogImage(image) : undefined,
      type: 'article',
      publishedTime: content.date,
      modifiedTime: content._updatedAt,
      section: documentSection(site, 'project'),
      tags: technologies,
      // Unlisted projects stay reachable by their URL but out of search results.
      noIndex: content.isUnlisted === true,
    }),
    authors: authorName ? [{ name: authorName }] : undefined,
    publisher: "cjoshmartin.com",
    keywords: technologies,
  };
}

export default async function Page(props: Props) {
  const params = await props.params;
  const [{ data: project }, seo] = await Promise.all([
    sanityFetch({
      query: PROJECT_QUERY,
      params: { slug: params.slug },
    }),
    getProjectSeo(params.slug),
  ]);

  if (!project) {
    notFound();
  }

  const {
    title,
    body,
    heroMedia,
    contentImage,
    client,
    isUnlisted,
  } = project;
  const medium = tagTitles(project.mediums);
  const technologies = tagTitles(project.technologies);
  const testimonials = toTestimonialViews(project.testimonials);

  return (
    <div className={styles.container}>
      {seo && (
        <JsonLd
          data={articleJsonLd(seo.site, {
            type: 'Article',
            path: documentPath('project', params.slug),
            headline: seo.title,
            description: seo.description,
            images: seo.image ? structuredDataImageUrls(seo.image) : [],
            datePublished: seo.content.date,
            dateModified: seo.content._updatedAt,
            section: documentSection(seo.site, 'project'),
            keywords: seo.technologies,
            author: seo.author,
          })}
        />
      )}
      {isUnlisted && <Banner />}
      <BackLink href="/projects" sticky="desktop" />
      <HeaderGenerator
        className={styles.headerImage}
        heroMedia={heroMedia}
        contentImage={contentImage}
      />
      <div className={styles.projectInfo}>
        <PageTitle>{title}</PageTitle>
        {client && <h3 style={{ fontWeight: "400" }}>Client: {client}</h3>}
        {/* Each medium and technology links to /projects filtered by it. */}
        <div className={styles.tagRow}>
          <h4>Medium:</h4>
          {medium.map((name) => (
            <Tag key={name} label={name} href={filterHref({}, 'medium', name)} />
          ))}
        </div>
        <div className={styles.tagRow}>
          <h5>Technologies:</h5>
          {technologies.map((name) => (
            <Tag key={name} label={name} href={filterHref({}, 'technologies', name)} />
          ))}
        </div>
      </div>
      <div className={styles.testimonials}>
        {testimonials.map((testimonial) => (
          <Testimonial testimonial={testimonial} key={testimonial.key} />
        ))}
      </div>
      <div className={styles.contentArea}>
        <RichText value={body} />
      </div>
      {/* <AuthorBio {...author} /> */}
      <Comments
        section="projects"
        slug={params.slug}
      />
    </div>
  );
}
