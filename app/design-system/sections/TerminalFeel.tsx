import { AsciiFluid } from '../../../components/design-system/ascii/AsciiFluid.tsx'
import { AsciiPortrait } from '../../../components/design-system/ascii/AsciiPortrait.tsx'
import { BracketLink } from '../../../components/design-system/navigation/BracketLink.tsx'
import type { TestimonialDemo } from '../demoTypes.ts'

/*
 * "Terminal feel", from the export's guidelines/brand-terminal.card.html: the black page with the
 * ASCII fluid behind it, the sticky header of bracket links, and the mint and white blocks.
 */
export function TerminalFeel({ portrait }: { portrait: TestimonialDemo | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ position: 'relative', overflow: 'hidden', background: 'var(--ascii-paper)', isolation: 'isolate', padding: '0 0 16px', minHeight: 400 }}>
        <AsciiFluid cellSize={12} animate style={{ zIndex: -1 }} />
        <header style={{ background: 'var(--background)', padding: 'var(--space-8) var(--space-8) var(--space-4)', fontSize: 'var(--text-h3)' }}>
          <nav style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-3)' }}>
            <BracketLink title="Home" href="#terminal" active />
            <BracketLink title="Portfolio" href="#terminal" />
            <BracketLink title="Blog" href="#terminal" />
          </nav>
        </header>
        <div style={{ maxWidth: 560, margin: '16px auto 0', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <section data-surface="mint" style={{ padding: 'var(--space-8)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <h1 style={{ margin: 0 }}>Who Am I?</h1>
            <h2 style={{ margin: 0 }}>Josh Martin</h2>
            <BracketLink variant="inline" onLight title="contact@cjoshmartin.com" href="#terminal" />
          </section>
          <section data-surface="paper" style={{ padding: 'var(--space-4)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-8)', alignItems: 'center' }}>
            <AsciiPortrait photoUrl={portrait?.image.url} alt={portrait?.image.alt} width={104} height={100} />
            <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
              <h3 style={{ margin: 0 }}>What People Have To Say,</h3>
            </div>
          </section>
        </div>
      </div>
      <span style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)' }}>
        Black page, sticky header, mint and white blocks · move the pointer over it
        {portrait ? ` · portrait: ${portrait.source.title}` : ''}
      </span>
    </div>
  )
}
