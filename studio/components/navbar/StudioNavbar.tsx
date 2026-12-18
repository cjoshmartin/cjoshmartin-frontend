/**
 * The Studio's top bar (REP-240, phase 3), connected through `studio.components.navbar`. It
 * replaces Sanity's bar with the design's, and adds the white staging bar under it in staging.
 *
 * If the new bar crashes, NavbarBoundary shows Sanity's own bar instead, and the staging bar stays.
 */
import {Component, type ErrorInfo, type ReactNode} from 'react'
import {type NavbarProps, useWorkspace} from 'sanity'

import {StagingBar} from './StagingBar.tsx'
import {TopBar} from './TopBar.tsx'

interface BoundaryProps {
  children: ReactNode
  /** Sanity's own bar, drawn only after a crash. */
  fallback: () => ReactNode
}

interface BoundaryState {
  failed: boolean
}

/** Shows Sanity's own bar if the new one throws while it renders. */
export class NavbarBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = {failed: false}

  static getDerivedStateFromError(): BoundaryState {
    return {failed: true}
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('The Studio top bar crashed; showing Sanity’s own bar instead.', error, info)
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback() : this.props.children
  }
}

/**
 * The top bar inside its safety net, and the staging bar under it in staging only. The staging
 * bar sits outside the net, so it stays when the top bar falls back to Sanity's.
 */
export function NavbarStack({
  workspaceName,
  topBar,
  fallback,
  stagingBar,
}: {
  workspaceName: string
  topBar: ReactNode
  fallback: () => ReactNode
  stagingBar: ReactNode
}) {
  return (
    <>
      <NavbarBoundary fallback={fallback}>{topBar}</NavbarBoundary>
      {workspaceName === 'staging' && stagingBar}
    </>
  )
}

export function StudioNavbar(props: NavbarProps) {
  const {name} = useWorkspace()
  return (
    <NavbarStack
      workspaceName={name}
      topBar={<TopBar actions={props.__internal_actions} />}
      fallback={() => props.renderDefault(props)}
      stagingBar={<StagingBar />}
    />
  )
}
