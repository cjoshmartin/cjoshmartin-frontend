import { AsciiFluid } from '../../../components/design-system/ascii/AsciiFluid.tsx'
import { AsciiPortrait } from '../../../components/design-system/ascii/AsciiPortrait.tsx'
import type { TestimonialDemo } from '../demoTypes.ts'
import { EmptyNote, From, Row, Spec } from './ui.tsx'

/** The ASCII fluid (page background and header settings) and the framed portrait. */
export function AsciiDemo({ testimonial }: { testimonial: TestimonialDemo | null }) {
  return (
    <Row align="flex-start">
      <Spec label="AsciiFluid · page background, 12px, swirl" style={{ flex: '1 1 220px', alignItems: 'stretch' }}>
        <div style={{ position: 'relative', height: 240, background: '#000' }}>
          <AsciiFluid cellSize={12} />
        </div>
      </Spec>
      <Spec label="AsciiFluid · header, 8px, pointer only" style={{ flex: '1 1 220px', alignItems: 'stretch' }}>
        <div style={{ position: 'relative', height: 240, background: '#000', border: '1px solid var(--gray-2)' }}>
          <AsciiFluid cellSize={8} animate={false} />
        </div>
      </Spec>
      {testimonial ? (
        <>
          <Spec
            label={
              <>
                AsciiPortrait · mint · hover for the photo
                <From {...testimonial.source} />
              </>
            }
          >
            <div style={{ background: '#fff', padding: 16 }}>
              <AsciiPortrait photoUrl={testimonial.image.url} alt="" />
            </div>
          </Spec>
          <Spec label="AsciiPortrait · white">
            <div style={{ background: '#fff', padding: 16 }}>
              <AsciiPortrait photoUrl={testimonial.image.url} tone="white" alt="" />
            </div>
          </Spec>
        </>
      ) : (
        <Spec label="AsciiPortrait">
          <EmptyNote>No testimonial with a photo in Sanity.</EmptyNote>
        </Spec>
      )}
    </Row>
  )
}
