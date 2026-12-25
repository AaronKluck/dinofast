import { BoxGeometry, type BufferGeometry } from 'three'
import type { Point } from '../../sculpt/fields'
import { lathe, pipe, place, rod } from './shapes'

/** The steel block, with a pulley at the front. `at` is its middle. */
export const engineBlock = ([x, y, z]: Point, full: boolean): BufferGeometry[] => [
  new BoxGeometry(0.42, 0.2, 0.26).translate(x, y, z),
  place(rod(0.1, 0.05, full), [x + 0.24, y + 0.01, z], [0, 0, Math.PI / 2]),
]

/** Six cylinders in a V on top of the block, each made of three rings. */
export function cylinders([x, y, z]: Point, full: boolean): BufferGeometry[] {
  const rings = [[0.12, 0.062], [0.16, 0.05], [0.2, 0.062]]
  const row = (side: number, along: number) =>
    rings.map(([up, size]) => place(rod(size, 0.03, full), [x + along, y + up, z + side * (0.01 + up * 0.55)], [side * 0.5, 0, 0]))
  return [-1, 1].flatMap((side) => [-0.13, 0, 0.13].flatMap((along) => row(side, along)))
}

/** An exhaust pipe through some points, with a wide end that points back and up. */
export function exhaust(points: Point[], full: boolean): BufferGeometry[] {
  const [x, y, z] = points[points.length - 1]
  const outline = [[0.05, 0], [0.085, 0.2], [0.085, 0.3], [0.066, 0.3], [0.05, 0.05], [0.0001, 0.05]]
  const flare = place(lathe(outline, full ? 24 : 10), [x + 0.04, y - 0.017, z], [0.05 * Math.sign(z), 0, 1.17])
  return [pipe(points, 0.05, full), flare]
}
