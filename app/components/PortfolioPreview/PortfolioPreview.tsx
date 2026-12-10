
import { ProjectType } from '@/lib/projects'
import { ProjectPreviewSection } from './ProjectPreviewSection'
import { sanityFetch } from '@/sanity/lib/live'
import { PORTFOLIO_PREVIEW_QUERY } from '@/sanity/lib/queries'
import { toProjectTileProps } from './projectTileProps'

/** The 3 newest listed client projects for the given audience. */
async function getResults(project_audience: string){
  const { data } = await sanityFetch({
    query: PORTFOLIO_PREVIEW_QUERY,
    params: { projectType: ProjectType.Client, audience: project_audience },
  })
  return data
}

export default async function PortfolioPreview({project_audience}: {project_audience: string}){
  const projects = (await getResults(project_audience)).map(toProjectTileProps)

  return (
    // The home page's white section (app/page.module.css :nth-child(even)).
    <ProjectPreviewSection
      title="Recent (Client) Projects"
      projects={projects}
      surface="paper"
      moreHref="/projects?project_type=CLI"
      moreLabel="See More (Client) Projects"
    >
          {/* <p>
            These are the projects I have found to pay my bills so far and you
            can look at the kind of work I can help you with in the future
          </p> */}
    </ProjectPreviewSection>
  );
}
