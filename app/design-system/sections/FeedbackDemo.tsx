import { Banner } from '../../../components/design-system/feedback/Banner.tsx'
import { ProgressBar } from '../../../components/design-system/feedback/ProgressBar.tsx'
import { Spinner } from '../../../components/design-system/feedback/Spinner.tsx'
import { Row, Spec, stretch } from './ui.tsx'

/** The unlisted banner, the pixel-ring spinner at its sizes, and the timer bars. */
export function FeedbackDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Spec label="Banner" style={stretch}>
        <Banner sticky={false} />
      </Spec>
      <Row align="flex-start">
        <Spec label="page · 70px ring (box shortened from 80vh)">
          <div style={{ width: 200, height: 160, background: '#000', border: '1px solid var(--gray-2)' }}>
            <Spinner height={160} />
          </div>
        </Spec>
        <Spec label="small · 28px, over a 480 × 320 image box">
          <div style={{ width: 240, height: 160, background: '#000', border: '1px solid var(--gray-2)' }}>
            <Spinner size="small" />
          </div>
        </Spec>
        <Spec label="small · over a 150px project tile">
          <div style={{ width: 150, height: 150, background: '#000', border: '2px solid #fff' }}>
            <Spinner size="small" />
          </div>
        </Spec>
      </Row>
      <Row align="flex-start">
        <Spec label="ProgressBar · 20s testimonial timer, on white · tone black · loop" style={{ flex: 1, minWidth: 260, alignItems: 'stretch' }}>
          <div style={{ background: '#fff', padding: 12 }}>
            <ProgressBar duration={20} tone="black" loop />
          </div>
        </Spec>
        <Spec label="ProgressBar · 20s, on white · tone black · no glow · loop" style={{ flex: 1, minWidth: 260, alignItems: 'stretch' }}>
          <div style={{ background: '#fff', padding: 12 }}>
            <ProgressBar duration={20} tone="black" glow={false} loop />
          </div>
        </Spec>
        <Spec label="ProgressBar · 10s, on black · mint · loop" style={{ flex: 1, minWidth: 260, alignItems: 'stretch' }}>
          <div style={{ background: '#000', padding: 12 }}>
            <ProgressBar duration={10} loop />
          </div>
        </Spec>
      </Row>
      <Spec label="ProgressBar · kiosk, 20px, no track · loop" style={stretch}>
        <ProgressBar duration={15} height={20} track={false} loop />
      </Spec>
      <Spec label="ProgressBar · kiosk, 20px, no track, on white · tone black · no glow · loop" style={stretch}>
        <div style={{ background: '#fff', padding: 12 }}>
          <ProgressBar duration={15} height={20} track={false} tone="black" glow={false} loop />
        </div>
      </Spec>
    </div>
  )
}
