import styles from '../projects.module.css'
import { PageTitle } from '@/components/design-system/content/PageTitle';
import { ProjectCard } from '@/components/design-system/cards/ProjectCard';
import { ClearFiltersButton } from '@/components/design-system/filters/ClearFiltersButton';
import { TagFilter } from '@/components/design-system/filters/TagFilter';
import { ProjectType } from '@/lib/projects';
import type { ProjectListingData } from './projectListing';
import {
  activeFilters,
  filterHref,
  filterProjects,
  mediumCounts,
  technologyCounts,
  type ProjectSearchParams,
} from './projectFilters';

export type { ProjectSearchParams } from './projectFilters';

export function ProjectFilteration({homePageData, searchParams}: {homePageData: ProjectListingData[], searchParams: ProjectSearchParams}) {

  const params = activeFilters(searchParams);
  const filteredData = filterProjects(homePageData, params);
  const tagCounts = {
    medium: mediumCounts(filteredData),
    technologies: technologyCounts(homePageData, params),
  };

    return (
      <div className={styles.container}>
        <div className={styles.filterContainer}>
          <PageTitle>Portfolio</PageTitle>
          {Object.keys(params).length > 0 && <ClearFiltersButton href="/projects" />}
          <TagFilter
            title="Medium"
            tags={tagCounts.medium}
            selected={params.medium}
            tagHref={(tag) => filterHref(params, 'medium', tag)}
          />
          <TagFilter
            title="Technologies"
            tags={tagCounts.technologies}
            selected={params.technologies}
            tagHref={(tag) => filterHref(params, 'technologies', tag)}
          />
        </div>
        <div className={styles.listItems}>
          {filteredData
          .map((project) => (
            <ProjectCard
              key={project.key}
              href={project.href}
              external={project.external}
              title={project.title}
              kind={project.projectType === ProjectType.Personal ? 'personal' : 'client'}
              minutes={project.readMinutes}
              client={project.client}
              mediums={project.mediums}
              technologies={project.technologies}
              intro={project.intro}
              image={project.thumbnail}
              imageAlt={project.imageAlt}
            />
          ))}
        </div>
      </div>
    );
}
