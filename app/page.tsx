import styles from './page.module.css'
import DesktopIntro, { type IntroAuthor } from './components/intro/DesktopIntro'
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
import PortableTextBody from './components/PortableTextBody/PortableTextBody'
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

  const introAuthor: IntroAuthor | undefined = author
    ? {
        firstName: author.firstName ?? undefined,
        lastName: author.lastName ?? undefined,
        jobTitle: author.jobTitle ?? undefined,
        location: author.location ?? undefined,
        email: stegaClean(author.email) ?? undefined,
        github: stegaClean(author.github) ?? undefined,
        image: hasAsset(author.image)
          ? {
              url: imageUrl(author.image, AUTHOR_IMAGE_WIDTH),
              alt: stegaClean(author.image.alt) ?? '',
              ...scaledDimensions(author.image, AUTHOR_IMAGE_WIDTH),
            }
          : undefined,
      }
    : undefined

  return (
    <>
      {/* Outside .body: its sections alternate colours with :nth-child, which counts a <script>. */}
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
        <DesktopIntro
          author={introAuthor}
          bio={<PortableTextBody value={bio} />}
        />
        {/* Only the first portrait is in the page: the browser loads the others as they rotate in. */}
        <Testimonial
          title="What People Have To Say,"
          testimonial={testimonials[0]}
          all={testimonials.map(withoutAsciiArt)}
        />

        {/* <h2
          style={{
            backgroundColor: "var(--third-color)",
            color: "var(--secondary-color)",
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
