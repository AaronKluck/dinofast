import { SphereGeometry, type BufferGeometry } from 'three'
import { SIDES, type Rig } from '../parts/rig'
import { both, tint } from '../parts/shapes'
import { ELBOW, HAND, onHead, TAIL_TIP } from './body'
import type { Joint } from './pose'

const DARK = '#2c2140'
/** How far the arm feathers point away from the body, as an angle. */
const OUT = 0.5

/** Real Velociraptors had feathers: we know because their arm bones have little bumps where these grew. */
export const feathers = (rig: Rig<Joint>, full: boolean): BufferGeometry[] => [
  ...tailFan(full).map((shape) => rig.attach(shape, (from) => from === 'tail')),
  ...headCrest(full).map((shape) => rig.attach(shape, (from) => from === 'skull')),
  ...armFeathers(rig, full),
]

export const armFeathers = (rig: Rig<Joint>, full: boolean): BufferGeometry[] =>
  SIDES.flatMap((side, i) => armFan(i, full).map((shape) => rig.attach(shape, (from) => from === `${side}-elbow`)))

/** Spread out flat, like a bird's. */
const tailFan = (full: boolean): BufferGeometry[] =>
  [-0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72].map((angle, i) => {
    const long = 0.92 - 0.55 * angle ** 2
    return feather(long, 0.1, full).rotateY(angle).rotateZ(-0.12).translate(TAIL_TIP[0] + 0.2, TAIL_TIP[1] + 0.006 * (i % 2), 0)
  })

/** Along the forearm, pointing back, down, and outwards past the knees. `side` is 0 for the left and 1 for the right. */
const armFan = (side: number, full: boolean): BufferGeometry[] =>
  Array.from({ length: 7 }, (_, i) => {
    const u = i / 6
    const along = (axis: 0 | 1) => ELBOW[axis] + (HAND[axis] - ELBOW[axis]) * u * 0.85
    const [x, y, z] = both([along(0), along(1), ELBOW[2] + 0.045 + 0.02 * (i % 2)])[side]
    return feather(0.66 - 0.24 * u, 0.06, full).rotateX(Math.PI / 2).rotateZ(0.05 + 0.6 * u).rotateY(side ? OUT : -OUT).translate(x, y, z)
  })

/** A row that stands up on the back of the head. */
const headCrest = (full: boolean): BufferGeometry[] =>
  Array.from({ length: 5 }, (_, i) => {
    const [x, y, z] = onHead(0.08 - i * 0.075, 0.17 - i * 0.032, 0)
    return feather(0.42 - 0.03 * i, 0.05, full).rotateX(Math.PI / 2).rotateZ(-0.95 + i * 0.2).translate(x, y, z)
  })

/** A flat, pointed feather that grows from 0 towards -x, with a dark band near its tip. */
function feather(long: number, wide: number, full: boolean): BufferGeometry {
  const shape = new SphereGeometry(1, full ? 10 : 6, full ? 14 : 7).rotateZ(Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = (1 - p.getX(i)) / 2
    // Widest past the middle, and then quickly to a point.
    const round = Math.max(0.05, Math.sqrt(1 - p.getX(i) ** 2))
    const width = (Math.sin(Math.PI * u ** 1.3) ** 0.8 * wide) / round
    p.setXYZ(i, -u * long, p.getY(i) * 0.012, p.getZ(i) * width)
  }
  shape.computeVertexNormals()
  return tint(shape, '#ffffff', (x) => [DARK, x < -long * 0.6 && x > -long * 0.86 ? 0.9 : 0])
}
