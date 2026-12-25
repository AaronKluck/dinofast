import { BufferAttribute, type BufferGeometry } from 'three'
import type { Point } from '../../sculpt/fields'
import { SIDES, type Rig, type Side } from '../parts/rig'
import { aim, both, lathe } from '../parts/shapes'
import { ARM, ARM_THICK, FINGERS } from './body'
import { CHAIN, type Joint } from './pose'

/**
 * Every part of both arms, each fixed to its own bone. The joints are round, so the arm can fold up completely
 * without getting squashed, which is what would happen to a single skin.
 */
export const arms = (rig: Rig<Joint>, full: boolean): BufferGeometry[] =>
  SIDES.flatMap((side) => {
    const onSide = (p: Point) => both(p)[SIDES.indexOf(side)]
    const parts = ARM.slice(1).map((end, i) => fixed(rig, side, i, link(onSide(ARM[i]), onSide(end), ARM_THICK[i], ARM_THICK[i + 1], full)))
    // The three small fingers belong to the part of the arm that ends at the handlebar.
    const fingers = FINGERS.flatMap((tip) => {
      const [knuckle, over]: Point[] = [[tip[0] - 0.07, tip[1] + 0.07, tip[2]], [tip[0] - 0.01, tip[1] + 0.055, tip[2]]]
      return [link(onSide(knuckle), onSide(over), 0.027, 0.025, full), link(onSide(over), onSide(tip), 0.025, 0.014, full)]
    })
    return [...parts, ...fingers.map((finger) => fixed(rig, side, 2, finger))]
  })

const fixed = (rig: Rig<Joint>, side: Side, part: number, shape: BufferGeometry): BufferGeometry =>
  rig.attach(shape, (from, to) => from === `${side}-${CHAIN[part]}` && to === `${side}-${CHAIN[part + 1]}`)

/** A round bar from a to b with round ends, for the `skin` material. */
function link(a: Point, b: Point, ra: number, rb: number, full: boolean): BufferGeometry {
  const way: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...way)
  const steps = full ? 5 : 2
  const cap = (r: number, y: number, from: number) =>
    Array.from({ length: steps + 1 }, (_, i) => from + ((i / steps) * Math.PI) / 2).map((t) => [Math.max(0.0001, Math.cos(t) * r), y + Math.sin(t) * r])
  const shape = aim(lathe([...cap(ra, 0, -Math.PI / 2), ...cap(rb, long, 0)], full ? 16 : 7), a, way)
  shape.deleteAttribute('uv')
  return shape.setAttribute('shade', new BufferAttribute(new Float32Array(shape.getAttribute('position').count).fill(0.92), 1))
}
