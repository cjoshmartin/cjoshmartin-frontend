'use client'

import { useState } from 'react'

import { ClearFiltersButton } from '../../../components/design-system/filters/ClearFiltersButton.tsx'
import { Tag } from '../../../components/design-system/filters/Tag.tsx'
import { TagFilter } from '../../../components/design-system/filters/TagFilter.tsx'
import { EmptyNote, Row, Spec } from './ui.tsx'

/**
 * Filter tags with the project counts in Sanity (mediums and technologies used by at least one
 * project, most used first). Selecting a medium or technology highlights it; Clear Filters resets
 * the technology.
 */
export function FiltersDemo({ mediums, technologies }: { mediums: Record<string, number>; technologies: Record<string, number> }) {
  const techNames = Object.keys(technologies)
  const [tech, setTech] = useState<string | null>(techNames[0] ?? null)
  const [medium, setMedium] = useState<string | null>(null)
  const sample = techNames[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Row>
        {sample ? (
          <>
            <Spec label="Tag · hover it">
              <Tag label={sample} count={technologies[sample]} onClick={() => setTech(sample)} />
            </Spec>
            <Spec label="Tag · no href or onClick: a label (project page)">
              <Tag label={sample} />
            </Spec>
          </>
        ) : (
          <Spec label="Tag">
            <EmptyNote>No technology used by a project in Sanity.</EmptyNote>
          </Spec>
        )}
        <Spec label="Tag · active">
          <Tag label="All" active />
        </Spec>
        <Spec label="ClearFiltersButton" style={{ flex: 1, alignItems: 'stretch' }}>
          <ClearFiltersButton onClick={() => setTech(null)} />
        </Spec>
      </Row>
      {Object.keys(mediums).length > 0 ? (
        <TagFilter title="Medium" tags={mediums} selected={medium} onSelect={setMedium} />
      ) : (
        <EmptyNote>No medium used by a project in Sanity.</EmptyNote>
      )}
      {techNames.length > 0 ? (
        <TagFilter title="Technologies" tags={technologies} selected={tech} onSelect={setTech} />
      ) : (
        <EmptyNote>No technology used by a project in Sanity.</EmptyNote>
      )}
      <span style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)' }}>Counts: projects in Sanity using each tag</span>
    </div>
  )
}
