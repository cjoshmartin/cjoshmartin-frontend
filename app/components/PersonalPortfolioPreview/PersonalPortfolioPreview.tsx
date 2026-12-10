import { ProjectType } from '@/lib/projects';
import { ProjectPreviewSection } from '../PortfolioPreview/ProjectPreviewSection';
import { sanityFetch } from '@/sanity/lib/live';
import { PORTFOLIO_PREVIEW_QUERY } from '@/sanity/lib/queries';
import { toProjectTileProps } from '../PortfolioPreview/projectTileProps';

/** The 3 newest listed personal projects for the given audience. */
async function getResults(project_audience: string){
  const { data } = await sanityFetch({
    query: PORTFOLIO_PREVIEW_QUERY,
    params: { projectType: ProjectType.Personal, audience: project_audience },
  })
  return data
}

// Gifs have to be smaller then 10Mb is the requirement from the backend.
// you can create and edit your gifs in photoshop
/// Clips mostly should be under 2 seconds so that you can get high qulity gifs
export default async function PortfolioPreview({project_audience}: {project_audience: string}){
    const projects = (await getResults(project_audience)).map(toProjectTileProps);

    return (
        // The home page's mint section (app/page.module.css :nth-child(odd)).
        <ProjectPreviewSection
          title="Recent (Personal) Projects"
          projects={projects}
          surface="mint"
          moreHref="/projects?project_type=PER"
          moreLabel="See More (Personal) Projects"
        >
          {/* <p>
            These are the projects I have done for myself as a learning exercise
            and keep me going in the morning
          </p> */}
        </ProjectPreviewSection>
    )
}
