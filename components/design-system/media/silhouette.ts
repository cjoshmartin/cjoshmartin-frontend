/*
 * Silhouette edges for ModelViewer's wireframe.
 *
 * EdgesGeometry only draws creases: edges where two faces meet at a sharp enough angle. Where a
 * smooth, rounded side turns away from the camera there is no crease, so its outline only shows as
 * the odd crease that happens to lie on it, and reads as a dotted line. This finds the smooth edges
 * that are on the outline from where the camera is: one of their two faces faces the camera and
 * the other faces away. They change as the model turns, so ModelViewer looks them up every frame.
 */

/** The smooth edges of a mesh: each edge's two end points and the normals of its two faces. */
export interface EdgeTable {
  /** Edge count. */
  count: number
  /** Per edge: start x, y, z, end x, y, z. */
  ends: Float32Array
  /** Per edge: first face normal x, y, z, second face normal x, y, z. */
  normals: Float32Array
}

/** Positions closer than this (in the model's units, 1e-4) are one vertex, as in EdgesGeometry. */
const PRECISION = 1e4

const vertexKey = (p: ArrayLike<number>, i: number) =>
  `${Math.round(p[i] * PRECISION)},${Math.round(p[i + 1] * PRECISION)},${Math.round(p[i + 2] * PRECISION)}`

/**
 * Finds the edges shared by two faces that meet at less than `creaseAngle` degrees: the ones
 * EdgesGeometry(geometry, creaseAngle) leaves out, and the only ones that can be a silhouette it
 * doesn't already draw. `positions` is a non-indexed triangle list (x, y, z per vertex, three
 * vertices per triangle), as STLLoader returns it. Edges with one face, or more than two, and
 * zero-area triangles are skipped.
 */
export function smoothEdges(positions: ArrayLike<number>, creaseAngle: number): EdgeTable {
  const minDot = Math.cos((creaseAngle * Math.PI) / 180)
  const triangles = Math.floor(positions.length / 9)
  const faceNormals = new Float32Array(triangles * 3)
  const valid = new Uint8Array(triangles)
  // Each edge (by its two vertex keys, sorted) → the faces it borders and where its ends are.
  const edges = new Map<string, { a: number; b: number; faces: number[] }>()
  for (let t = 0; t < triangles; t++) {
    const o = t * 9
    const ux = positions[o + 3] - positions[o], uy = positions[o + 4] - positions[o + 1], uz = positions[o + 5] - positions[o + 2]
    const vx = positions[o + 6] - positions[o], vy = positions[o + 7] - positions[o + 1], vz = positions[o + 8] - positions[o + 2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const length = Math.hypot(nx, ny, nz)
    if (!(length > 0)) continue
    nx /= length; ny /= length; nz /= length
    faceNormals.set([nx, ny, nz], t * 3)
    valid[t] = 1
    const keys = [vertexKey(positions, o), vertexKey(positions, o + 3), vertexKey(positions, o + 6)]
    for (let k = 0; k < 3; k++) {
      const i = k, j = (k + 1) % 3
      if (keys[i] === keys[j]) continue
      const key = keys[i] < keys[j] ? `${keys[i]}|${keys[j]}` : `${keys[j]}|${keys[i]}`
      const edge = edges.get(key)
      if (edge) edge.faces.push(t)
      else edges.set(key, { a: o + i * 3, b: o + j * 3, faces: [t] })
    }
  }
  const ends: number[] = []
  const normals: number[] = []
  for (const { a, b, faces } of Array.from(edges.values())) {
    if (faces.length !== 2 || !valid[faces[0]] || !valid[faces[1]]) continue
    const n1 = faces[0] * 3, n2 = faces[1] * 3
    const dot = faceNormals[n1] * faceNormals[n2] + faceNormals[n1 + 1] * faceNormals[n2 + 1] + faceNormals[n1 + 2] * faceNormals[n2 + 2]
    // A crease: EdgesGeometry draws it already.
    if (dot <= minDot) continue
    ends.push(positions[a], positions[a + 1], positions[a + 2], positions[b], positions[b + 1], positions[b + 2])
    normals.push(faceNormals[n1], faceNormals[n1 + 1], faceNormals[n1 + 2], faceNormals[n2], faceNormals[n2 + 1], faceNormals[n2 + 2])
  }
  return { count: ends.length / 6, ends: Float32Array.from(ends), normals: Float32Array.from(normals) }
}

/**
 * Writes the edges that are on the outline when seen from `eye` (in the model's own coordinates)
 * into `out` as line segments (x, y, z per end, two ends per edge), and returns how many ends it
 * wrote. `out` must hold `table.count * 6` numbers. An edge is on the outline when one of its faces
 * faces the eye and the other faces away.
 */
export function silhouette(table: EdgeTable, eye: { x: number; y: number; z: number }, out: Float32Array): number {
  const { ends, normals } = table
  let written = 0
  for (let e = 0; e < table.count; e++) {
    const o = e * 6
    // Both faces contain the edge's start, so it serves as a point on either face.
    const dx = eye.x - ends[o], dy = eye.y - ends[o + 1], dz = eye.z - ends[o + 2]
    const front1 = normals[o] * dx + normals[o + 1] * dy + normals[o + 2] * dz > 0
    const front2 = normals[o + 3] * dx + normals[o + 4] * dy + normals[o + 5] * dz > 0
    if (front1 === front2) continue
    out.set(ends.subarray(o, o + 6), written * 3)
    written += 2
  }
  return written
}
