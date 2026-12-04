import { ProjectType } from '../components/PortfolioPreview/ProjectType';
import { Metadata } from 'next';
import { ProjectFilteration, type ProjectSearchParams } from './__components/ProjectFilteration';
import { FocusModes } from '../components/Context/FocusMode';
import { sanityFetch } from '@/sanity/lib/live';
import { PROJECTS_LIST_QUERY } from '@/sanity/lib/queries';
import { toProjectListingData } from './__components/projectListing';
import { pageMetadata, pageTitle } from '@/lib/seo';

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

  const ProjectLookUpText: Record<string, string> = {
    [ProjectType.Personal]: 'Personal',
    [ProjectType.Client]: 'Client',
  }

  const projectType = Array.isArray(searchParams?.project_type)
    ? searchParams.project_type[0]
    : searchParams?.project_type

  // An unknown project_type shows every project, so it is titled "All".
  const projectTypeText = (projectType && ProjectLookUpText[projectType]) || "All"
  const projecTypeText = projectTypeText + " Projects"
  return pageMetadata({
    // The filtered lists are views of /projects, which is their canonical URL.
    path: '/projects',
    title: pageTitle(projecTypeText),
    shareTitle: projecTypeText,
    description: `${projectTypeText === 'All' ? 'Client and personal' : projectTypeText} projects by Josh Martin, a Chicago based freelance programmer: mobile apps, web applications and embedded projects.`,
  })
}

export default async function Page(props: Props) {
  const searchParams = await props.searchParams;
  const homePageData = await getResults();


  return (
      <ProjectFilteration homePageData={homePageData} searchParams={searchParams ?? {}} />
  )
}
