import { stegaClean } from '@sanity/client/stega';
import ProjectShower, { type Project } from './__compoents/ProjectShower';
import { tagTitles } from '@/lib/projects';
import { toTestimonialView } from '../components/Testimonial/testimonialView';
import { withoutAsciiArt } from '../components/Testimonial/lazyAsciiArt';
import { sanityFetch } from '@/sanity/lib/live';
import { SCREEN_PROJECTS_QUERY } from '@/sanity/lib/queries';
import { hasAsset, imageUrl } from '@/sanity/lib/image';
import { staticPageMetadata } from '@/sanity/lib/siteSettings';

/**
 * A display of every project, for a screen: kept out of search results. Its title is edited in
 * Sanity, in Site settings (Pages).
 */
export function generateMetadata() {
  return staticPageMetadata('screenPage');
}

/** Widest rendition of a project preview image (shown at 150px, GIFs stay animated). */
const PREVIEW_IMAGE_WIDTH = 600

/** Every listed (not unlisted) project, newest first, with its first testimonial. */
async function getData(): Promise<Project[]>{
  const { data } = await sanityFetch({ query: SCREEN_PROJECTS_QUERY })
  return data.map((project) => ({
    key: project._id,
    title: project.title ?? '',
    imageAlt: stegaClean(project.title) ?? '',
    previewImageUrl: hasAsset(project.previewImage) ? imageUrl(project.previewImage, PREVIEW_IMAGE_WIDTH) : undefined,
    medium: tagTitles(project.mediums),
    technologies: tagTitles(project.technologies),
    // Without its ASCII art: the card hides the portrait here.
    testimonial: project.testimonial ? withoutAsciiArt(toTestimonialView(project.testimonial)) : undefined,
  }))
}


export default async function Page(){
    const data = await getData();
    return <ProjectShower projects={data}/>;
    
}
