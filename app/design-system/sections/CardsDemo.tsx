import { PostCard } from '../../../components/design-system/cards/PostCard.tsx'
import { ProjectCard } from '../../../components/design-system/cards/ProjectCard.tsx'
import { ProjectTile } from '../../../components/design-system/cards/ProjectTile.tsx'
import { RecommendedPostCard } from '../../../components/design-system/cards/RecommendedPostCard.tsx'
import { ServiceItem } from '../../../components/design-system/cards/ServiceItem.tsx'
import type { DemoData, ProjectDemo } from '../demoTypes.ts'
import { EmptyNote, From, Row, Spec, stretch } from './ui.tsx'

function ProjectCardSpec({ project, label, empty }: { project: ProjectDemo | null; label: string; empty: string }) {
  if (!project) {
    return (
      <Spec label={label} style={stretch}>
        <EmptyNote>{empty}</EmptyNote>
      </Spec>
    )
  }
  return (
    <Spec
      label={
        <>
          {label}
          {project.external ? ', external' : ', case study'}
          <From {...project.source} />
        </>
      }
      style={stretch}
    >
      <ProjectCard
        href={project.href}
        title={project.title}
        kind={project.kind}
        external={project.external}
        minutes={project.minutes}
        client={project.client}
        mediums={project.mediums}
        technologies={project.technologies}
        intro={project.intro}
        image={project.image?.url}
        imageAlt={project.image?.alt}
      />
    </Spec>
  )
}

/** Blog, project and service cards, each showing the newest matching document in Sanity. */
export function CardsDemo({ post, clientProject, personalProject, tiles, service }: Pick<DemoData, 'post' | 'clientProject' | 'personalProject' | 'tiles' | 'service'>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {post ? (
        <Spec
          label={
            <>
              PostCard
              <From {...post.source} />
            </>
          }
          style={stretch}
        >
          <PostCard
            href={post.source.href}
            title={post.title}
            minutes={post.minutes}
            date={post.date}
            intro={post.intro}
            image={post.image?.url}
            imageAlt={post.image?.alt}
          />
        </Spec>
      ) : (
        <Spec label="PostCard" style={stretch}>
          <EmptyNote>No blog post in Sanity.</EmptyNote>
        </Spec>
      )}
      <ProjectCardSpec project={clientProject} label="ProjectCard · client (mint)" empty="No client project in Sanity." />
      <ProjectCardSpec project={personalProject} label="ProjectCard · personal (white)" empty="No personal project in Sanity." />
      <Row align="flex-start">
        <Spec label={`ProjectTile ×${tiles.length} on mint · the newest projects`} style={{ flex: '1 1 420px', alignItems: 'stretch' }}>
          {tiles.length > 0 ? (
            <div style={{ background: 'var(--mint)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
              {tiles.map((p) => (
                <ProjectTile
                  key={p.href}
                  href={p.href}
                  name={p.title}
                  external={p.external}
                  client={p.client}
                  mediums={p.mediums}
                  technologies={p.technologies}
                  image={p.image?.url}
                  imageAlt={p.image?.alt}
                />
              ))}
            </div>
          ) : (
            <EmptyNote>No project in Sanity.</EmptyNote>
          )}
        </Spec>
        {post ? (
          <Spec
            label={
              <>
                RecommendedPostCard
                <From {...post.source} />
              </>
            }
          >
            <RecommendedPostCard href={post.source.href} title={post.title} minutes={post.minutes} intro={post.intro} image={post.image?.url} />
          </Spec>
        ) : (
          <Spec label="RecommendedPostCard">
            <EmptyNote>No blog post in Sanity.</EmptyNote>
          </Spec>
        )}
      </Row>
      {service ? (
        <Spec
          label={
            <>
              ServiceItem on mint
              <From {...service.source} />
            </>
          }
          style={stretch}
        >
          <div style={{ background: 'var(--mint)', color: '#000' }}>
            <ServiceItem
              href={service.href}
              title={service.title}
              description={service.description}
              linkText={service.linkText}
              image={service.image?.url}
              imageAlt={service.image?.alt}
            />
          </div>
        </Spec>
      ) : (
        <Spec label="ServiceItem on mint" style={stretch}>
          <EmptyNote>No service in Sanity.</EmptyNote>
        </Spec>
      )}
    </div>
  )
}
