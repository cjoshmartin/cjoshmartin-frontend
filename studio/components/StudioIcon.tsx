import type {ComponentType, SVGProps} from 'react'

import {pixelPath} from '../../components/design-system/icons/pixelGrid.ts'
import {PIXEL_ICONS, type PixelIconName} from '../../components/design-system/icons/registry.ts'

/** The master the Studio draws: 11 pixels fits its 13 to 16px text. */
const GRID = 11

const icons = new Map<PixelIconName, ComponentType<SVGProps<SVGSVGElement>>>()

/**
 * One of the site's pixel icons as a component, wherever Sanity takes an icon (schema types, tabs,
 * lists, workspaces).
 *
 * Sanity sizes icons by font size, in odd pixel sizes (17, 21, 25...). The outer SVG has no
 * viewBox, so one unit is one screen pixel: the drawing sits in the middle at its own size, and
 * every pixel stays sharp.
 *
 * The same name always gives the same component.
 */
export function studioIcon(name: PixelIconName): ComponentType<SVGProps<SVGSVGElement>> {
  const known = icons.get(name)
  if (known) return known

  const path = pixelPath(PIXEL_ICONS[name].masters[GRID]!)

  function StudioIcon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        data-sanity-icon={name}
        width="1em"
        height="1em"
        fill="currentColor"
        shapeRendering="crispEdges"
        aria-hidden={props['aria-label'] ? undefined : true}
        role={props['aria-label'] ? 'img' : undefined}
        xmlns="http://www.w3.org/2000/svg"
        {...props}
      >
        <svg x="50%" y="50%" overflow="visible">
          <path transform={`translate(-${GRID / 2} -${GRID / 2})`} d={path} />
        </svg>
      </svg>
    )
  }
  StudioIcon.displayName = `StudioIcon(${name})`
  icons.set(name, StudioIcon)
  return StudioIcon
}
