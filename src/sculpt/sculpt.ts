import { BufferAttribute, BufferGeometry } from 'three'
import type { Field, Point } from './fields'
import { Grid, type Bounds } from './grid'

/** The 12 edges of a cell, as pairs of corners. A corner's bits say which way it is from the first: x, y, z. */
const EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
]

/**
 * Turns a left-right symmetric field into triangles ("surface nets"). Smaller steps give more triangles.
 * `shade` says what else blocks light; the result is kept in the "shade" attribute, from 0 (dark crease) to 1 (open).
 */
export function sculpt(field: Field, bounds: Bounds, step: number, shade: Field = field): BufferGeometry {
  const grid = new Grid(field, bounds, step)
  const { points, cells } = findPoints(grid)
  const settled = points.map((p) => settle(field, p, step))
  const geometry = new BufferGeometry()
  const add = (name: string, values: number[], size: number) => geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size))
  add('position', settled.flatMap((s) => s.at), 3)
  add('normal', settled.flatMap((s) => s.normal), 3)
  add('shade', settled.map((s) => openness(shade, s.at, s.normal)), 1)
  return geometry.setIndex(findFaces(grid, cells))
}

/** One point in every cell that the surface passes through, and which cell has which point. */
function findPoints(grid: Grid): { points: Point[]; cells: Int32Array } {
  const points: Point[] = []
  const cells = new Int32Array(grid.nx * grid.ny * grid.nz)
  grid.eachCell(0, (i, j, k) => {
    const point = crossing(grid, i, j, k)
    if (point) cells[grid.index(i, j, k)] = points.push(point) - 1
  })
  return { points, cells }
}

/** The average of the places where the surface cuts the cell's edges. */
function crossing(grid: Grid, i: number, j: number, k: number): Point | undefined {
  const corner = (c: number) => grid.value(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))
  let [x, y, z, count] = [0, 0, 0, 0]
  for (const [a, b] of EDGES) {
    const [va, vb] = [corner(a), corner(b)]
    if (va < 0 === vb < 0) continue
    const t = va / (va - vb)
    const along = (bit: number) => ((a >> bit) & 1) + (((b >> bit) & 1) - ((a >> bit) & 1)) * t
    ;[x, y, z, count] = [x + along(0), y + along(1), z + along(2), count + 1]
  }
  return count ? grid.point(i + x / count, j + y / count, k + z / count) : undefined
}

/** Two triangles around every grid line that goes through the surface. */
function findFaces(grid: Grid, cells: Int32Array): number[] {
  const index: number[] = []
  const quad = (corners: number[][], flip: boolean) => {
    const [a, b, c, d] = corners.map(([i, j, k]) => cells[grid.index(i, j, k)])
    index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]))
  }
  grid.eachCell(1, (i, j, k) => {
    const inside = grid.value(i, j, k) < 0
    if (inside !== grid.value(i + 1, j, k) < 0) quad([[i, j - 1, k - 1], [i, j, k - 1], [i, j - 1, k], [i, j, k]], !inside)
    if (inside !== grid.value(i, j + 1, k) < 0) quad([[i - 1, j, k - 1], [i, j, k - 1], [i - 1, j, k], [i, j, k]], inside)
    if (inside !== grid.value(i, j, k + 1) < 0) quad([[i - 1, j - 1, k], [i, j - 1, k], [i - 1, j, k], [i, j, k]], !inside)
  })
  return index
}

/** Slides a point onto the real surface, but never far enough to fold the mesh. */
function settle(field: Field, start: Point, step: number): { at: Point; normal: Point } {
  let [at, normal] = [start, outward(field, start)]
  for (let pass = 0; pass < 2; pass++) {
    const d = Math.max(-step / 3, Math.min(step / 3, field(...at)))
    at = [at[0] - normal[0] * d, at[1] - normal[1] * d, at[2] - normal[2] * d]
    normal = outward(field, at)
  }
  return { at, normal }
}

function outward(field: Field, [x, y, z]: Point): Point {
  const e = 0.004
  const gx = field(x + e, y, z) - field(x - e, y, z)
  const gy = field(x, y + e, z) - field(x, y - e, z)
  const gz = field(x, y, z + e) - field(x, y, z - e)
  const length = Math.hypot(gx, gy, gz) || 1
  return [gx / length, gy / length, gz / length]
}

/** How much light gets to a point, from how close other surfaces are in front of it. */
function openness(shade: Field, at: Point, normal: Point): number {
  let blocked = 0
  for (const far of [0.07, 0.14, 0.21, 0.28, 0.35]) {
    const d = shade(at[0] + normal[0] * far, at[1] + normal[1] * far, at[2] + normal[2] * far)
    blocked += Math.max(0, far - d) / (far * 5)
  }
  return Math.max(0, 1 - blocked)
}
