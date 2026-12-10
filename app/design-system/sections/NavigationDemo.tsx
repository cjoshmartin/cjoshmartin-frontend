import { BackLink } from '../../../components/design-system/navigation/BackLink.tsx'
import { BracketLink } from '../../../components/design-system/navigation/BracketLink.tsx'
import { SiteFooter } from '../../../components/design-system/navigation/SiteFooter.tsx'
import { SiteHeader } from '../../../components/design-system/navigation/SiteHeader.tsx'
import { TableOfContents } from '../../../components/design-system/navigation/TableOfContents.tsx'
import type { OutlineDemo } from '../demoTypes.ts'
import { EmptyNote, From, Row, Spec, stretch } from './ui.tsx'

/** Bracket links in their four states, the header, the back link, the outline and the footer. */
export function NavigationDemo({ outline }: { outline: OutlineDemo | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Row>
        <Spec label="default">
          <BracketLink title="Blog" href="#navigation" />
        </Spec>
        <Spec label="hover · scale 1.1">
          <BracketLink title="Blog" href="#navigation" state="hover" />
        </Spec>
        <Spec label="active · no brackets">
          <BracketLink title="Blog" href="#navigation" state="active" />
        </Spec>
        <Spec label="visited">
          <BracketLink title="Blog" href="#navigation" state="visited" />
        </Spec>
        <Spec label="inline · on black">
          <BracketLink variant="inline" title="contact@cjoshmartin.com" href="#navigation" />
        </Spec>
        <Spec label="inline · on mint">
          <span style={{ background: 'var(--mint)', color: '#000', padding: '4px 8px' }}>
            <BracketLink variant="inline" onLight title="contact@cjoshmartin.com" href="#navigation" />
          </span>
        </Spec>
      </Row>
      <Spec label="SiteHeader · move the pointer over it">
        <div style={{ border: '1px solid var(--gray-2)', alignSelf: 'stretch' }}>
          <SiteHeader sticky={false} activeHref="/" />
        </div>
      </Spec>
      <Row align="flex-start" gap={24}>
        {/* The link's black <u> padding spills 1rem below its line box, so the label sits lower. */}
        <Spec label="BackLink" style={{ gap: 22 }}>
          <BackLink sticky={false} />
        </Spec>
        {outline ? (
          <Spec
            label={
              <>
                TableOfContents
                <From {...outline.source} />
              </>
            }
          >
            <TableOfContents headings={outline.headings} top={0} />
          </Spec>
        ) : (
          <Spec label="TableOfContents">
            <EmptyNote>No blog post with headings in Sanity.</EmptyNote>
          </Spec>
        )}
      </Row>
      <Spec label="SiteFooter" style={stretch}>
        <SiteFooter />
      </Spec>
    </div>
  )
}
