/**
 * ModelViewer's outline pass (components/design-system/media/silhouette.ts): the smooth edges of a
 * rounded side that are on the outline from where the camera is, which EdgesGeometry never draws.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { silhouette, smoothEdges } from '../components/design-system/media/silhouette.ts'

/**
 * A closed prism around the z axis (a cylinder with `sides` flat sides), radius 1, from z = -1 to 1,
 * as a non-indexed triangle list with outward-facing triangles, like STLLoader returns.
 */
function prism(sides: number): Float32Array {
  const out: number[] = []
  const at = (i: number) => [Math.cos((i / sides) * Math.PI * 2), Math.sin((i / sides) * Math.PI * 2)]
  for (let i = 0; i < sides; i++) {
    const [x1, y1] = at(i), [x2, y2] = at(i + 1)
    out.push(x1, y1, -1, x2, y2, -1, x2, y2, 1) // side
    out.push(x1, y1, -1, x2, y2, 1, x1, y1, 1) // side
    out.push(0, 0, 1, x1, y1, 1, x2, y2, 1) // top cap
    out.push(0, 0, -1, x2, y2, -1, x1, y1, -1) // bottom cap
  }
  return Float32Array.from(out)
}

/** The outline seen from `eye`, as edges [[x, y, z], [x, y, z]]. */
function outlineFrom(positions: Float32Array, eye: { x: number; y: number; z: number }) {
  const table = smoothEdges(positions, 30)
  const out = new Float32Array(table.count * 6)
  const ends = silhouette(table, eye, out)
  const edges: number[][][] = []
  for (let i = 0; i < ends * 3; i += 6) edges.push([Array.from(out.subarray(i, i + 3)), Array.from(out.subarray(i + 3, i + 6))])
  return edges
}

describe('the STL viewer outline', () => {
  it('keeps only smooth edges: the ones between the rounded sides, not the creases EdgesGeometry draws', () => {
    // 16 sides meet at 22.5°, under 30°; the rim between a side and a cap is a 90° crease.
    const table = smoothEdges(prism(16), 30)
    // 16 edges between sides, 16 diagonals across the sides, and 2 × 16 spokes inside the flat caps.
    assert.equal(table.count, 64)
    for (let e = 0; e < table.count; e++) {
      const z1 = table.ends[e * 6 + 2], z2 = table.ends[e * 6 + 5]
      assert.ok(!(z1 === z2 && Math.abs(z1) === 1 && Math.hypot(table.ends[e * 6], table.ends[e * 6 + 1]) > 0.99 && Math.hypot(table.ends[e * 6 + 3], table.ends[e * 6 + 4]) > 0.99), 'no rim edge')
    }
  })

  it('draws the two side edges on the outline, wherever the camera is around it', () => {
    for (const eye of [{ x: 50, y: 0, z: 0 }, { x: 0, y: -50, z: 0 }, { x: 30, y: 30, z: 5 }]) {
      const edges = outlineFrom(prism(16), eye)
      assert.equal(edges.length, 2, JSON.stringify(eye))
      for (const [a, b] of edges) {
        // Vertical edges at the rounded side's far left and right, as the camera sees them.
        assert.equal(a[0], b[0]); assert.equal(a[1], b[1])
        const sideways = (a[0] * eye.y - a[1] * eye.x) / Math.hypot(eye.x, eye.y)
        assert.ok(Math.abs(sideways) > 0.9, `edge at ${a} is not on the outline from ${JSON.stringify(eye)}`)
      }
    }
  })

  it('draws nothing on a box: all its edges are creases', () => {
    // Two triangles per face of a unit cube.
    const quads = [
      [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
      [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
      [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
    ]
    const cube = Float32Array.from(quads.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]))
    assert.deepEqual(outlineFrom(cube, { x: 10, y: 7, z: 4 }), [])
  })
})
