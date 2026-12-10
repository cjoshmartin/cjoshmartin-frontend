import type { ReactNode } from 'react'

import { Button } from '@/components/design-system/actions/Button'
import { ProjectTile } from '@/components/design-system/cards/ProjectTile'

import type { ProjectTileData } from './projectTileProps'
import styles from './PortfolioPreview.module.css'

/**
 * A home page section of recent projects: a heading, the project tiles and a "See More" button to
 * the filtered /projects list. Nothing renders when there is no project. The section's mint or
 * white background comes from the home page (app/page.module.css); `surface` tells the tiles which.
 */
export function ProjectPreviewSection({ title, projects, surface, moreHref, moreLabel, children }: {
  title: string
  projects: ProjectTileData[]
  surface: 'mint' | 'paper'
  moreHref: string
  moreLabel: string
  /** Under the heading. */
  children?: ReactNode
}) {
  if (projects.length < 1) {
    return null;
  }

  return (
      <div className={styles.container} >
        <div>
          <h2 style={{ paddingLeft: "1rem" }}>{title}</h2>
          {children}
        </div>
        <br />
        <div className={styles.profileContainer}>
          {/* Unlisted projects are excluded and the list is limited to 3 by PORTFOLIO_PREVIEW_QUERY. */}
          {projects.map(({ key, ...project }) => (
            <ProjectTile key={key} surface={surface} {...project} />
          ))}
        </div>
        <div className={styles.buttonContainer}>
          <Button variant="outline" href={moreHref}>
            {moreLabel}
          </Button>
        </div>
      </div>
  );
}
