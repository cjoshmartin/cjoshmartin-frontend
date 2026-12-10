import styles from './page.module.css'
import Testimonial from './components/Testimonial'
import PortfolioPreview from './components/PortfolioPreview/PortfolioPreview'
import PersonalPortfolioPreview from './components/PersonalPortfolioPreview'
import CTASection from './components/CTASection/CTASection'
import ResumeSection from './components/ResumeSection/ResumeSection'
import { Metadata } from 'next'
import { stegaClean } from '@sanity/client/stega'
import { Services } from './components/Services/Services'
import { Meetup } from './__compoents/Meetup'
import { Esty } from './__compoents/Esty'
import { FocusModes } from './components/Context/FocusMode'
import { RichText } from '@/components/design-system/content/RichText'
import { ProfileIntro } from '@/components/design-system/content/ProfileIntro'
import { toTestimonialViews } from './components/Testimonial/testimonialView'
import { withoutAsciiArt } from './components/Testimonial/lazyAsciiArt'
import { sanityFetch } from '@/sanity/lib/live'
import { HOME_PAGE_QUERY, HOME_PAGE_SEO_QUERY, TESTIMONIALS_QUERY } from '@/sanity/lib/queries'
import { hasAsset, imageUrl, ogImage, personImageUrl, scaledDimensions } from '@/sanity/lib/image'
import { documentTitle, homePageTitle, pageMetadata } from '@/lib/seo'
import { homePageJsonLd } from '@/lib/structuredData'
import { getSiteSettings } from '@/sanity/lib/siteSettings'
import JsonLd from './components/JsonLd'

/** Widest rendition of the profile photo (the original is 937px wide). */
const AUTHOR_IMAGE_WIDTH = 1000

export async function generateMetadata(): Promise<Metadata> {
  const [{ data: content }, { site }] = await Promise.all([
    sanityFetch({ query: HOME_PAGE_SEO_QUERY, stega: false }),
    getSiteSettings(),
  ])

  if (!content) {
    throw new Error('generateMetadata: the "homePage" document was not found in Sanity.')
  }

  // The SEO title, else the site name (lib/seo-rules.ts). The <title> adds the site name after an
  // SEO title.
  const title = homePageTitle(site, content.seo?.title)
  // The SEO image, else the author's photo (else the site's default).
  const image = [content.seo?.image, content.authorImage].find(hasAsset)

  // metadataBase: new URL('http://badideas.cards'),
  return pageMetadata(site, {
    path: '/',
    title: documentTitle(site, 'homePage', title),
    shareTitle: title,
    // Without an SEO description, the site's default description.
    description: content.seo?.description,
    image: image ? ogImage(image) : undefined,
  })
}

// Query parameters (for example ?utm_source=...) are ignored: drafts are only shown in Draft Mode.
export default async function Home() {
  const [{ data: content }, { data: seo }, { site }, { data: allTestimonials }] = await Promise.all([
    sanityFetch({
      query: HOME_PAGE_QUERY,
      params: { audience: FocusModes.Developer },
    }),
    // The same values as the metadata, without Visual Editing markers, for the structured data.
    sanityFetch({ query: HOME_PAGE_SEO_QUERY, stega: false }),
    getSiteSettings(),
    // Every published testimonial, newest first: they are not chosen on the home page.
    sanityFetch({ query: TESTIMONIALS_QUERY }),
  ])

  if (!content) {
    throw new Error('Home: the "homePage" document was not found in Sanity.')
  }

  const { author, bio, services } = content
  const testimonials = toTestimonialViews(allTestimonials)

  // Attribute values (the links, the photo) have stega removed.
  const authorImage = hasAsset(author?.image) ? author.image : undefined
  const authorImageSize = authorImage ? scaledDimensions(authorImage, AUTHOR_IMAGE_WIDTH) : undefined

  return (
    <>
      {/* Each section sets its own mint or white block (data-surface): the intro, services and
          personal projects are mint; the testimonials, client projects and résumé are white. */}
      {seo && (
        <JsonLd
          data={homePageJsonLd(site, {
            title: homePageTitle(site, seo.seo?.title),
            description: seo.seo?.description,
            person: {
              ...seo.author,
              imageUrl: hasAsset(seo.authorImage) ? personImageUrl(seo.authorImage) : undefined,
            },
          })}
        />
      )}
      <div className={styles.body}>
        <div data-surface="mint" style={{ width: '100%' }}>
          <ProfileIntro
            firstName={author?.firstName ?? ''}
            lastName={author?.lastName ?? ''}
            jobTitle={author?.jobTitle ?? ''}
            location={author?.location ?? ''}
            email={stegaClean(author?.email) ?? 'contact@cjoshmartin.com'}
            github={stegaClean(author?.github) ?? undefined}
            image={authorImage ? imageUrl(authorImage, AUTHOR_IMAGE_WIDTH) : undefined}
            imageAlt={stegaClean(authorImage?.alt) ?? ''}
            imageWidth={authorImageSize?.width}
            imageHeight={authorImageSize?.height}
            bio={<RichText value={bio} />}
          />
        </div>
        {/* No ASCII portraits in the page: the cards draw each person's dithered photo. */}
        <Testimonial
          title="What People Have To Say,"
          testimonials={testimonials.map(withoutAsciiArt)}
          surface="paper"
        />

        {/* <h2
          style={{
            backgroundColor: "var(--foreground)",
            color: "var(--background)",
            padding: "1rem",
            width: "100%",
          }}
        >
          Brands I have worked with
        </h2> */}
        <Services services={services ?? []} />
        <PortfolioPreview project_audience={FocusModes.Developer}/>
        <PersonalPortfolioPreview project_audience={FocusModes.Developer} />
        {/* <Meetup /> */}
        {/* <Esty /> */}

        {/* <h2>Experence</h2>
       <h2>What do I Do?</h2> */}
        {/* <h2>
          <a href="https://storage.googleapis.com/images-for-cms/documents/Josh_Martin_-_Resume.pdf">
            [ contact@cjoshmartin.com ]
          </a>
        </h2>
        <a
          href="https://storage.googleapis.com/images-for-cms/documents/Josh_Martin_-_Resume.pdf"
          target="_blank"
        >
          <h2>[ Download Resume ]</h2>
        </a> */}
        <ResumeSection />
        {/*<CTASection />*/}
      </div>
    </>
  );
}
