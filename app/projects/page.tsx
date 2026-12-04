import { ProjectType } from '../components/PortfolioPreview/ProjectType';
import { Metadata } from 'next';
import { ProjectFilteration, type ProjectSearchParams } from './__components/ProjectFilteration';
import { FocusModes } from '../components/Context/FocusMode';
import { sanityFetch } from '@/sanity/lib/live';
import { PROJECTS_LIST_QUERY } from '@/sanity/lib/queries';
import { toProjectListingData } from './__components/projectListing';
import { staticPageMetadata } from '@/sanity/lib/siteSettings';

/** Every listed (not unlisted) developer-audience project, newest first. */
async function getResults(){
  const { data } = await sanityFetch({
    query: PROJECTS_LIST_QUERY,
    params: { audience: FocusModes.Developer },
  })
  return data.map(toProjectListingData)
}
type Props = {
  searchParams: Promise<ProjectSearchParams>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;

  // Each list's title and description are edited in Sanity, in Site settings (Pages).
  const ProjectLookUpText: Record<string, 'personalProjectsPage' | 'clientProjectsPage'> = {
    [ProjectType.Personal]: 'personalProjectsPage',
    [ProjectType.Client]: 'clientProjectsPage',
  }

  const projectType = Array.isArray(searchParams?.project_type)
    ? searchParams.project_type[0]
    : searchParams?.project_type

  // An unknown project_type shows every project, so it gets the list of all projects' title.
  // The filtered lists are views of /projects, which is their canonical URL.
  return staticPageMetadata((projectType && ProjectLookUpText[projectType]) || 'projectsPage')
}

export default async function Page(props: Props) {
  const searchParams = await props.searchParams;
  const homePageData = await getResults();


  return (
      <ProjectFilteration homePageData={homePageData} searchParams={searchParams ?? {}} />
  )
}
