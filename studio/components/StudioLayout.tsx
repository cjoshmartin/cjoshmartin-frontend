import {type LayoutProps, useWorkspace} from 'sanity'

import {accentCss} from '../theme/css.ts'
import {ACCENTS, type StudioWorkspace} from '../theme/tokens.ts'

/** The Studio, with the accent of the open workspace for the parts that take no theme. */
export function StudioLayout(props: LayoutProps) {
  const {name} = useWorkspace()
  const accent = ACCENTS[name as StudioWorkspace] ?? ACCENTS.production
  return (
    <>
      <style>{accentCss(accent)}</style>
      {props.renderDefault(props)}
    </>
  )
}
