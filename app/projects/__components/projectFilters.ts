/*
 * The /projects filters: `project_type`, `medium` and `technologies` query params, each with one
 * value. `project_audience` is ignored. Kept apart from the page so the rules can be tested.
 */

export type ProjectSearchParams = { [key: string]: string | string[] | undefined }

/** The fields of a listed project that the filters read. */
export interface FilterableProject {
  projectType?: string
  mediums: string[]
  technologies: string[]
}

/** One value per filter: a repeated query param (`?medium=a&medium=b`) uses the first value. */
function firstValues(searchParams: ProjectSearchParams): Record<string, string> {
  return Object.fromEntries(
    Object.entries(searchParams)
      .map(([key, value]): [string, string | undefined] => [key, Array.isArray(value) ? value[0] : value])
      .filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}

/** The filters in the URL, in their URL order, without `project_audience`. */
export function activeFilters(searchParams: ProjectSearchParams): Record<string, string> {
  return Object.fromEntries(
    Object.entries(firstValues(searchParams)).filter(
      ([key]) => key !== "project_audience"
    )
  );
}

function matchesProjectType(project: FilterableProject, params: Record<string, string>) {
  return !params?.project_type || project.projectType === params?.project_type;
}

function matchesMedium(project: FilterableProject, params: Record<string, string>) {
  return !params?.medium || project.mediums.some((m: string) => m.trim() === params?.medium);
}

function matchesTechnologies(project: FilterableProject, params: Record<string, string>) {
  return !params?.technologies || project.technologies.some((t: string) => t.trim() === params?.technologies);
}

/** The projects that match every filter (all of them when there is no filter). */
export function filterProjects<T extends FilterableProject>(projects: T[], params: Record<string, string>): T[] {
  if (!params || Object.keys(params).length < 1) {
    return projects;
  }
  return projects.filter(
    (project) => matchesProjectType(project, params) && matchesMedium(project, params) && matchesTechnologies(project, params)
  );
}

/** Tag title → how many of the projects use it. */
function countTags(projects: FilterableProject[], tagsOf: (project: FilterableProject) => string[]): Record<string, number> {
  return projects.reduce((acc: Record<string, number>, project) => {
    tagsOf(project).forEach((tag: string) => {
      const name = tag.trim();
      acc[name] = (acc[name] ?? 0) + 1;
    })
    return acc;
  }, {})
}

/** The medium counts: over the projects shown. */
export function mediumCounts(filteredProjects: FilterableProject[]): Record<string, number> {
  return countTags(filteredProjects, (project) => project.mediums)
}

/**
 * The technology counts: over the projects of the chosen type and medium, so a technology filter
 * still lists the other technologies to switch to.
 */
export function technologyCounts(projects: FilterableProject[], params: Record<string, string>): Record<string, number> {
  return countTags(
    projects.filter((project) => matchesProjectType(project, params) && matchesMedium(project, params)),
    (project) => project.technologies
  )
}

/**
 * The /projects URL with filter `key` set to `value`, or removed for null ("All"), keeping the
 * other filters in their order. The same URL next/link built from `{ pathname, query }`.
 */
export function filterHref(params: Record<string, string>, key: string, value: string | null): string {
  const query = { ...params };
  if (value === null) {
    delete query[key];
  } else {
    query[key] = value;
  }
  const search = new URLSearchParams(query).toString();
  return search ? `/projects?${search}` : '/projects';
}
