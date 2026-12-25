import { SphereGeometry, type BufferGeometry } from 'three'
import type { Point } from '../../sculpt/fields'
import { both, place } from './shapes'

/** The tips of short round toes, spread around the front of a foot. */
export const spreadToes = ([x, y, z]: Point, reach: number, angles: number[]): Point[] =>
  angles.map((a) => [x + Math.cos(a) * reach, y - 0.022, z + Math.sin(a) * reach * 0.95])

/** A hoof on the end of every toe, pointing away from the middle of the foot, on the left and the right. */
export const hooves = (toes: Point[], foot: Point, size: number, full: boolean): BufferGeometry[] =>
  toes.flatMap(([x, y, z]) => {
    const out = Math.atan2(z - foot[2], x - foot[0])
    const tip: Point = [x + Math.cos(out) * 0.03, y - 0.004, z + Math.sin(out) * 0.03]
    return both(tip).map((at) => place(hoof(size, full), at, [0, -out * Math.sign(at[2]), 0]))
  })

const hoof = (size: number, full: boolean) => new SphereGeometry(1, full ? 14 : 7, full ? 9 : 4).scale(size * 0.9, size * 0.85, size)
