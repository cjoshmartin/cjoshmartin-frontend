/*
 * Step 1 of adding a pixel icon (docs/design-system/pixel-icons.md): fetch a Tabler outline icon
 * and trace it at 11, 9, 7 and 5 pixels, as a starting point to draw the masters by hand.
 *
 *   npm run icons:tabler -- <name or https://tabler.io/icons/icon/<name>> [--frame] [--file icon.svg]
 *
 * --frame  map Tabler's whole 24px frame to the grid instead of the icon's own bounds (keeps a
 *          small icon small).
 * --file   trace a local SVG instead of downloading one.
 *
 * Prints each trace, then an icon file with the traced rows to edit in
 * components/design-system/icons/pixel/<name>.ts. Every traced pixel is solid (a): decide what is
 * the dithered container (b) and clean each master by hand before you register it.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { parseSvg, rasterize } from './trace.mjs'

const ROOT = join(import.meta.dirname, '..', '..')
const SIZES = [11, 9, 7, 5]
const SOURCES = [
  (name) => `https://raw.githubusercontent.com/tabler/tabler-icons/main/icons/outline/${name}.svg`,
  (name) => `https://cdn.jsdelivr.net/npm/@tabler/icons@latest/icons/outline/${name}.svg`,
]

const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const file = flags.has('--file') ? args[args.indexOf('--file') + 1] : undefined
const input = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--file')[0]

/** "brand-rust" from a name or a tabler.io URL such as https://tabler.io/icons/icon/brand-rust. */
function iconName(value) {
  if (!value) return undefined
  const fromUrl = /tabler\.io\/icons\/icon\/([a-z0-9-]+)/i.exec(value)
  return (fromUrl ? fromUrl[1] : value).trim().toLowerCase().replace(/\.svg$/, '')
}

async function download(name) {
  for (const source of SOURCES) {
    const url = source(name)
    try {
      const response = await fetch(url)
      if (response.ok) return { svg: await response.text(), url }
    } catch {
      // Try the next source.
    }
  }
  return null
}

const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

const name = iconName(input) ?? iconName(file?.split('/').pop())
if (!name && !file) {
  console.error('Usage: npm run icons:tabler -- <tabler icon name or tabler.io URL> [--frame] [--file icon.svg]')
  process.exit(1)
}

let svg
let from
if (file) {
  svg = readFileSync(file, 'utf8')
  from = file
} else {
  const result = await download(name)
  if (!result) {
    console.error(`Couldn't download the Tabler outline icon "${name}". Check the name on https://tabler.io/icons (outline style).`)
    process.exit(1)
  }
  ;({ svg, url: from } = result)
}

const { meta, viewBox, polylines } = parseSvg(svg)
const fit = flags.has('--frame') ? 'frame' : 'content'
const traces = Object.fromEntries(SIZES.map((n) => [n, rasterize(polylines, n, { fit, viewBox })]))
const already = existsSync(join(ROOT, 'components/design-system/icons/pixel', `${name}.ts`))

console.log(`${name}  ·  https://tabler.io/icons/icon/${name}`)
console.log(`source: ${from}`)
if (meta.category) console.log(`Tabler category: ${meta.category}`)
if (meta.tags) console.log(`tags: ${meta.tags}`)
if (already) console.log(`\nNote: components/design-system/icons/pixel/${name}.ts already exists.`)
console.log(`\nTraced at each master size (fit: ${fit}). █ = traced stroke. A reference, not a finished master.\n`)

const blocks = SIZES.map((n) => traces[n].map((row) => row.replace(/a/g, '██').replace(/\./g, '··')))
console.log(SIZES.map((n) => `${n}×${n}`.padEnd(n * 2)).join('   '))
for (let r = 0; r < SIZES[0]; r++) console.log(blocks.map((b, i) => (b[r] ?? '').padEnd(SIZES[i] * 2)).join('   ').trimEnd())

const masters = [...SIZES]
  .reverse()
  .map((n) => `    ${n}: {\n      rows: [\n${traces[n].map((row) => `        '${row}',`).join('\n')}\n      ],\n    },`)
  .join('\n')
console.log(`
Starting point for components/design-system/icons/pixel/${name}.ts. Before you register it:
- mark the container or background shape as dithered (b) and keep the main symbol solid (a);
- clean every master by hand: one empty pixel between strokes, simplify at 7 and 5;
- pick the group; then run: npm run icons:check -- ${name}

import { definePixelIcon } from '../pixelGrid.ts'

/**
 * Tabler ${name}: https://tabler.io/icons/icon/${name}
 */
export const ${camel(name)} = definePixelIcon({
  name: '${name}',
  group: '${meta.category === 'Brand' ? 'Tech logos' : 'Interface'}', // Interface, Social, Tech or Tech logos
  masters: {
${masters}
  },
})`)
