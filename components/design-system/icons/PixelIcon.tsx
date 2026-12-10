import type { CSSProperties } from 'react'

import { FittedPixelIcon } from './FittedPixelIcon.tsx'
import { PixelIconSvg } from './PixelIconSvg.tsx'
import { resolveFit, type MasterSize } from './pixelGrid.ts'
import { PIXEL_ICONS, type PixelIconName } from './registry.ts'

/*
 * Pixel icon, from the Claude Design handoff "Pixel Icon Library": a Tabler outline icon redrawn
 * as 1px bitmaps at 5, 7, 9 and 11 pixels. It sits on the text baseline in currentColor and draws
 * the master and whole-number scale closest to the cap height of its text. The main symbol is
 * solid; containers are dithered.
 *
 * Works in server and client components. With `size` (or both `master` and `scale`) it renders on
 * the server with no client JS; without, FittedPixelIcon reads the inherited font size in the
 * browser. Add icons with docs/design-system/pixel-icons.md.
 */
export interface PixelIconProps {
  /** Tabler icon name, e.g. "external-link". Every name is in PIXEL_ICON_NAMES (icons/registry.ts). */
  name: PixelIconName
  /** Font size in px to fit to. Set it when you know the text size: the icon renders on the server and ships no JS. Without it, the icon fits the font size it inherits, in the browser. */
  size?: number
  /** Force a master (5, 7, 9 or 11). One the icon doesn't have falls back to the nearest drawn master. */
  master?: MasterSize
  /** Force a whole-number scale. */
  scale?: number
  /** Accessible name. Without it the icon is decorative (aria-hidden): give one to an icon-only link or button. */
  label?: string
  /** Debug grid: pixel lines, and faint dots where the dither removed a pixel. */
  grid?: boolean
  /** Class on the <svg>. */
  className?: string
  /** Style on the <svg>, e.g. a color. */
  style?: CSSProperties
}

export function PixelIcon({ name, size, master, scale, label, grid, className, style }: PixelIconProps) {
  // A name from outside TypeScript (a CMS field, say) may not be in the set.
  const icon = PIXEL_ICONS[name]
  if (!icon) return null

  if (size !== undefined || (master !== undefined && scale !== undefined)) {
    const fit = resolveFit(icon.masters, { fontSize: size, master, scale })
    return (
      <PixelIconSvg
        name={name}
        master={icon.masters[fit.master]!}
        n={fit.master}
        scale={fit.scale}
        label={label}
        grid={grid}
        className={className}
        style={style}
      />
    )
  }
  return (
    <FittedPixelIcon
      name={name}
      masters={icon.masters}
      master={master}
      scale={scale}
      label={label}
      grid={grid}
      className={className}
      style={style}
    />
  )
}
