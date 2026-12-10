/*
 * Traces a Tabler outline SVG into 1px pixel grids at the master sizes, as a starting point for
 * drawing a pixel icon by hand (docs/design-system/pixel-icons.md). No dependencies.
 *
 * Every stroke becomes a polyline (arcs and curves are sampled), then each grid draws the
 * polylines as 1px, 8-connected lines and drops the L-shaped elbows of curves ("pixel perfect"),
 * keeping the sharp corners of the source. The result is a reference, not a finished master: it
 * doesn't know what is solid and what is a dithered container.
 */

const NUMBER = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/

/** An SVG path's `d` as polylines in the SVG's own units: one per subpath, `closed` when it ends with Z. */
export function pathToPolylines(d) {
  const lines = []
  let i = 0
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++
  }
  const num = () => {
    skip()
    const m = NUMBER.exec(d.slice(i))
    if (!m) throw new Error(`path: expected a number at ${i}: "${d.slice(i, i + 12)}"`)
    i += m[0].length
    return parseFloat(m[0])
  }
  const flag = () => {
    skip()
    const c = d[i++]
    if (c !== '0' && c !== '1') throw new Error(`path: expected an arc flag at ${i - 1}`)
    return c === '1'
  }
  let cmd = null
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  let current = null
  let cubicCtrl = null
  let quadCtrl = null
  const lineTo = (nx, ny) => {
    if (!current) {
      current = { points: [[x, y]], closed: false }
      lines.push(current)
    }
    current.points.push([nx, ny])
    x = nx
    y = ny
  }

  while (true) {
    skip()
    if (i >= d.length) break
    if (/[a-zA-Z]/.test(d[i])) cmd = d[i++]
    else if (!cmd || /[zZ]/.test(cmd)) throw new Error(`path: unexpected "${d[i]}" at ${i}`)
    const rel = cmd === cmd.toLowerCase()
    const ox = rel ? x : 0
    const oy = rel ? y : 0
    const C = cmd.toUpperCase()
    let nextCubic = null
    let nextQuad = null
    if (C === 'M') {
      x = num() + ox
      y = num() + oy
      startX = x
      startY = y
      current = { points: [[x, y]], closed: false }
      lines.push(current)
      cmd = rel ? 'l' : 'L'
    } else if (C === 'L') {
      const nx = num() + ox
      lineTo(nx, num() + oy)
    } else if (C === 'H') {
      lineTo(num() + ox, y)
    } else if (C === 'V') {
      lineTo(x, num() + oy)
    } else if (C === 'C' || C === 'S') {
      let x1
      let y1
      if (C === 'C') {
        x1 = num() + ox
        y1 = num() + oy
      } else {
        ;[x1, y1] = cubicCtrl ? [2 * x - cubicCtrl[0], 2 * y - cubicCtrl[1]] : [x, y]
      }
      const x2 = num() + ox
      const y2 = num() + oy
      const ex = num() + ox
      const ey = num() + oy
      const [x0, y0] = [x, y]
      for (let k = 1; k <= 16; k++) {
        const t = k / 16
        const u = 1 - t
        lineTo(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey)
      }
      nextCubic = [x2, y2]
    } else if (C === 'Q' || C === 'T') {
      let x1
      let y1
      if (C === 'Q') {
        x1 = num() + ox
        y1 = num() + oy
      } else {
        ;[x1, y1] = quadCtrl ? [2 * x - quadCtrl[0], 2 * y - quadCtrl[1]] : [x, y]
      }
      const ex = num() + ox
      const ey = num() + oy
      const [x0, y0] = [x, y]
      for (let k = 1; k <= 12; k++) {
        const t = k / 12
        const u = 1 - t
        lineTo(u * u * x0 + 2 * u * t * x1 + t * t * ex, u * u * y0 + 2 * u * t * y1 + t * t * ey)
      }
      nextQuad = [x1, y1]
    } else if (C === 'A') {
      const rx = num()
      const ry = num()
      const rotation = num()
      const large = flag()
      const sweep = flag()
      const ex = num() + ox
      const ey = num() + oy
      for (const [px, py] of arcPoints(x, y, rx, ry, rotation, large, sweep, ex, ey)) lineTo(px, py)
    } else if (C === 'Z') {
      if (current) {
        lineTo(startX, startY)
        current.closed = true
      }
      current = null
      x = startX
      y = startY
    } else {
      throw new Error(`path: unsupported command "${cmd}"`)
    }
    cubicCtrl = nextCubic
    quadCtrl = nextQuad
  }
  return lines.filter((line) => line.points.length > 1)
}

/** Points along an SVG arc (endpoint form), after the start point. SVG 1.1 implementation notes F.6.5. */
function arcPoints(x1, y1, rx, ry, rotationDeg, large, sweep, x2, y2) {
  if ((x1 === x2 && y1 === y2) || rx === 0 || ry === 0) return [[x2, y2]]
  const phi = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  const dx = (x1 - x2) / 2
  const dy = (y1 - y2) / 2
  const x1p = cos * dx + sin * dy
  const y1p = -sin * dx + cos * dy
  rx = Math.abs(rx)
  ry = Math.abs(ry)
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
  if (lambda > 1) {
    rx *= Math.sqrt(lambda)
    ry *= Math.sqrt(lambda)
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
  let coef = Math.sqrt(Math.max(0, num / den))
  if (large === sweep) coef = -coef
  const cxp = (coef * rx * y1p) / ry
  const cyp = (-coef * ry * x1p) / rx
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2
  const angle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const start = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
  let delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
  if (!sweep && delta > 0) delta -= 2 * Math.PI
  else if (sweep && delta < 0) delta += 2 * Math.PI
  const steps = Math.max(4, Math.ceil(Math.abs(delta) / (Math.PI / 24)))
  const points = []
  for (let k = 1; k <= steps; k++) {
    const t = start + (delta * k) / steps
    points.push([cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos])
  }
  points[points.length - 1] = [x2, y2]
  return points
}

const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`).exec(tag)
  return m ? m[1] : undefined
}
const n = (tag, name, fallback = 0) => {
  const v = attr(tag, name)
  return v === undefined ? fallback : parseFloat(v)
}

/**
 * Every stroke of an SVG as polylines, plus its viewBox and the metadata in Tabler's header comment.
 * Handles path, line, polyline, polygon, rect, circle and ellipse; skips anything with stroke="none"
 * (Tabler's invisible 24×24 frame).
 */
export function parseSvg(svg) {
  const meta = {}
  const comment = /<!--([\s\S]*?)-->/.exec(svg)
  if (comment) {
    for (const line of comment[1].split('\n')) {
      const m = /^\s*([a-z]+):\s*(.*)$/.exec(line)
      if (m) meta[m[1]] = m[2].replace(/^\[|\]$/g, '').replace(/^"|"$/g, '')
    }
  }
  const svgTag = /<svg\b[^>]*>/.exec(svg)?.[0] ?? ''
  const viewBox = (attr(svgTag, 'viewBox') ?? '0 0 24 24').split(/[\s,]+/).map(Number)
  const polylines = []
  for (const [tag, name] of svg.matchAll(/<(path|line|polyline|polygon|rect|circle|ellipse)\b[^>]*>/g)) {
    if (attr(tag, 'stroke') === 'none') continue
    if (name === 'path') polylines.push(...pathToPolylines(attr(tag, 'd') ?? ''))
    else if (name === 'line') polylines.push({ points: [[n(tag, 'x1'), n(tag, 'y1')], [n(tag, 'x2'), n(tag, 'y2')]], closed: false })
    else if (name === 'polyline' || name === 'polygon') {
      const nums = (attr(tag, 'points') ?? '').trim().split(/[\s,]+/).map(Number)
      const points = []
      for (let k = 0; k + 1 < nums.length; k += 2) points.push([nums[k], nums[k + 1]])
      if (name === 'polygon' && points.length) points.push(points[0])
      polylines.push({ points, closed: name === 'polygon' })
    } else if (name === 'rect') {
      const [x, y, w, h] = [n(tag, 'x'), n(tag, 'y'), n(tag, 'width'), n(tag, 'height')]
      const rx = Math.min(n(tag, 'rx', n(tag, 'ry')), w / 2)
      const ry = Math.min(n(tag, 'ry', rx), h / 2)
      const d = rx || ry
        ? `M${x + rx} ${y}h${w - 2 * rx}a${rx} ${ry} 0 0 1 ${rx} ${ry}v${h - 2 * ry}a${rx} ${ry} 0 0 1 ${-rx} ${ry}h${2 * rx - w}a${rx} ${ry} 0 0 1 ${-rx} ${-ry}v${2 * ry - h}a${rx} ${ry} 0 0 1 ${rx} ${-ry}z`
        : `M${x} ${y}h${w}v${h}h${-w}z`
      polylines.push(...pathToPolylines(d))
    } else {
      const [cx, cy] = [n(tag, 'cx'), n(tag, 'cy')]
      const rx = name === 'circle' ? n(tag, 'r') : n(tag, 'rx')
      const ry = name === 'circle' ? rx : n(tag, 'ry')
      polylines.push(...pathToPolylines(`M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`))
    }
  }
  return { meta, viewBox, polylines }
}

/** How far a polyline turns at a vertex, in degrees: above this it is a sharp corner to keep. */
const SHARP_TURN = 35

/**
 * The polylines as an n × n grid of rows ('a' lit, '.' empty).
 * fit "content" (default) stretches the strokes' bounding box to the grid; "frame" maps Tabler's
 * 2–22 live area to it, which keeps the icon's size relative to other Tabler icons.
 */
export function rasterize(polylines, size, { fit = 'content', viewBox = [0, 0, 24, 24] } = {}) {
  const all = polylines.flatMap((line) => line.points)
  if (!all.length) return Array.from({ length: size }, () => '.'.repeat(size))
  let minX
  let minY
  let span
  let offX = 0
  let offY = 0
  if (fit === 'frame') {
    const pad = viewBox[2] / 12
    minX = viewBox[0] + pad
    minY = viewBox[1] + pad
    span = viewBox[2] - 2 * pad
  } else {
    minX = Math.min(...all.map((p) => p[0]))
    minY = Math.min(...all.map((p) => p[1]))
    const w = Math.max(...all.map((p) => p[0])) - minX
    const h = Math.max(...all.map((p) => p[1])) - minY
    span = Math.max(w, h) || 1
    offX = (span - w) / 2
    offY = (span - h) / 2
  }
  const k = (size - 1) / span
  const toCell = ([px, py]) => [0.5 + (px - minX + offX) * k, 0.5 + (py - minY + offY) * k]
  const clamp = (v) => Math.min(size - 1, Math.max(0, Math.floor(v)))
  const grid = Array.from({ length: size }, () => Array(size).fill(false))

  for (const line of polylines) {
    const pts = line.points.map(toCell)
    const src = line.points
    // Walk the polyline pixel by pixel, flagging the pixels of sharp vertices.
    const walk = []
    const push = (c, r, sharp) => {
      const last = walk[walk.length - 1]
      if (last && last.c === c && last.r === r) {
        last.sharp ||= sharp
        return
      }
      walk.push({ c, r, sharp })
    }
    const turn = (j) => {
      const prev = src[j - 1] ?? (line.closed ? src[src.length - 2] : undefined)
      const next = src[j + 1] ?? (line.closed ? src[1] : undefined)
      if (!prev || !next) return 180
      const a1 = Math.atan2(src[j][1] - prev[1], src[j][0] - prev[0])
      const a2 = Math.atan2(next[1] - src[j][1], next[0] - src[j][0])
      let d = Math.abs(a2 - a1) * (180 / Math.PI)
      if (d > 180) d = 360 - d
      return d
    }
    for (let j = 0; j < pts.length; j++) {
      const [x1, y1] = pts[j]
      push(clamp(x1), clamp(y1), turn(j) > SHARP_TURN)
      const next = pts[j + 1]
      if (!next) break
      const [x2, y2] = next
      const dx = x2 - x1
      const dy = y2 - y1
      // Step along the longer axis through every pixel center strictly between the two points.
      const major = Math.abs(dx) >= Math.abs(dy)
      const [from, to] = major ? [x1, x2] : [y1, y2]
      const centers = []
      for (let i = Math.floor(Math.min(from, to) - 0.5); i + 0.5 < Math.max(from, to); i++) {
        if (i + 0.5 > Math.min(from, to)) centers.push(i)
      }
      if (to < from) centers.reverse()
      for (const i of centers) {
        const t = (i + 0.5 - from) / (to - from)
        if (major) push(clamp(i), clamp(y1 + t * dy), false)
        else push(clamp(x1 + t * dx), clamp(i), false)
      }
    }
    // Pixel perfect: drop the elbow of an L where a diagonal step would do, unless it is a sharp corner.
    const kept = []
    for (let j = 0; j < walk.length; j++) {
      const a = kept[kept.length - 1]
      const b = walk[j]
      const c = walk[j + 1]
      if (a && c && !b.sharp && Math.abs(a.c - c.c) === 1 && Math.abs(a.r - c.r) === 1) continue
      kept.push(b)
    }
    for (const { c, r } of kept) grid[r][c] = true
  }
  return grid.map((row) => row.map((on) => (on ? 'a' : '.')).join(''))
}
