import { Testimonial } from '../../../components/design-system/testimonial/Testimonial.tsx'
import type { TestimonialDemo as TestimonialData } from '../demoTypes.ts'
import { EmptyNote, From, Spec, stretch } from './ui.tsx'

/** The newest testimonial with a photo: dithered portrait (mint and white), and without the portrait (/screen). */
export function TestimonialDemo({ testimonial }: { testimonial: TestimonialData | null }) {
  if (!testimonial) {
    return <EmptyNote>No testimonial with a photo in Sanity.</EmptyNote>
  }
  const { source, image, ...person } = testimonial
  const from = <From {...source} />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Spec
        label={
          <>
            Testimonial on white · mint portrait · hover it
            {from}
          </>
        }
        style={stretch}
      >
        <div style={{ background: '#fff' }}>
          <Testimonial title="What People Have To Say," {...person} photo={image.url} />
        </div>
      </Spec>
      <Spec label='Testimonial · tone="white"' style={stretch}>
        <div style={{ background: '#fff' }}>
          <Testimonial {...person} photo={image.url} tone="white" />
        </div>
      </Spec>
      <Spec label="Testimonial · hideImage (/screen)" style={stretch}>
        <Testimonial {...person} hideImage />
      </Spec>
    </div>
  )
}
