/*
 * Checks the pixel icons and previews them (docs/design-system/pixel-icons.md).
 *
 *   npm run icons:check                  check every icon
 *   npm run icons:check -- <name> ...    check every icon, then preview these
 *
 * The check: each master is n rows of n characters of a, b and ., 9 and 11 are drawn, the group
 * is known, and every file in components/design-system/icons/pixel/ is registered under its own
 * name. The preview prints each master as it renders (dither applied), the size each step of the
 * type scale draws, and solid pixels that touch a dithered one. Exits 1 when the check fails.
 */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { bestFit, MASTER_SIZES, pixels, validatePixelIcon } from '../../components/design-system/icons/pixelGrid.ts'
import { PIXEL_ICONS, PIXEL_ICON_NAMES } from '../../components/design-system/icons/registry.ts'

const ROOT = join(import.meta.dirname, '..', '..')
const TYPE_SCALE = [12, 14, 16, 18, 20, 24, 28, 32, 48]

const errors = PIXEL_ICON_NAMES.flatMap((name) => validatePixelIcon(PIXEL_ICONS[name]))
const files = readdirSync(join(ROOT, 'components/design-system/icons/pixel')).filter((f) => f.endsWith('.ts'))
for (const file of files) {
  const name = file.replace(/\.ts$/, '')
  if (!PIXEL_ICONS[name]) errors.push(`${file}: not registered in components/design-system/icons/registry.ts (or its name isn't "${name}")`)
}
console.log(errors.length ? errors.join('\n') : `ok: ${PIXEL_ICON_NAMES.length} icons`)

for (const name of process.argv.slice(2)) {
  const icon = PIXEL_ICONS[name]
  if (!icon) {
    console.log(`\n${name}: not in the set`)
    continue
  }
  console.log(`\n${name} · ${icon.group} · https://tabler.io/icons/icon/${name}`)
  console.log('██ drawn   ░░ dithered pixel the dither drops   ·· empty\n')
  console.log(MASTER_SIZES.map((n) => (icon.masters[n] ? `${n}×${n}` : `${n}: none`).padEnd(n * 2)).join('   '))
  const blocks = MASTER_SIZES.map((n) => {
    const master = icon.masters[n]
    if (!master) return []
    const lit = pixels(master)
    return master.rows.map((row, r) => Array.from(row, (k, c) => (lit[r][c] ? '██' : k === 'b' ? '░░' : '··')).join(''))
  })
  for (let r = 0; r < 11; r++) console.log(blocks.map((b, i) => (b[r] ?? '').padEnd(MASTER_SIZES[i] * 2)).join('   ').trimEnd())

  console.log('\nOn the type scale: ' + TYPE_SCALE.map((px) => {
    const fit = bestFit(px, icon.masters)
    return `${px}px ${fit.master}×${fit.scale}`
  }).join(' · '))

  // Solid pixels next to a drawn dithered one merge into one shape at 1×.
  for (const n of MASTER_SIZES) {
    const master = icon.masters[n]
    if (!master) continue
    const lit = pixels(master)
    const touches = []
    master.rows.forEach((row, r) => Array.from(row).forEach((k, c) => {
      if (k !== 'a') return
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        if (master.rows[r + dr]?.[c + dc] === 'b' && lit[r + dr][c + dc]) touches.push(`row ${r} col ${c}`)
      }
    }))
    if (touches.length) {
      console.log(`${n}: solid next to a drawn dithered pixel at ${[...new Set(touches)].join(', ')}`)
      console.log('   (fine where they are meant to join, like pins on a body; otherwise leave a gap)')
    }
  }
}

process.exitCode = errors.length ? 1 : 0
