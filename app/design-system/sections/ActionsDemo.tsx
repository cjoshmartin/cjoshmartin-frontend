import { Button } from '../../../components/design-system/actions/Button.tsx'
import { Row, Spec } from './ui.tsx'

/** Buttons: the three variants, disabled, large, and outline on mint. Sample labels from the site. */
export function ActionsDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Row>
        <Spec label="primary">
          <Button>Primary</Button>
        </Spec>
        <Spec label="secondary">
          <Button variant="secondary">Read More</Button>
        </Spec>
        <Spec label="outline">
          <Button variant="outline">See More (Personal) Projects</Button>
        </Spec>
        <Spec label="disabled">
          <Button disabled>Disabled</Button>
        </Spec>
      </Row>
      <Row>
        <Spec label="primary · lg">
          <Button size="lg">View / Download Resume</Button>
        </Spec>
        <Spec label="outline on mint">
          <div style={{ background: 'var(--mint)', padding: 12 }}>
            <Button variant="outline">See More (Client) Projects</Button>
          </div>
        </Spec>
      </Row>
    </div>
  )
}
