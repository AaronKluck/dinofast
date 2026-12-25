import { ball, box, egg, limb, melt, mirror, type Field, type Point } from '../../sculpt/fields'
import { spreadToes } from '../parts/feet'
import { TABLE } from './car'

/** The size of the head. A real Stegosaurus had a tiny one, so 1 is already much too big, which makes it cute. */
export const H = 1.22
/** The middle of the skull. */
export const SKULL: Point = [1.26, 1.86, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(0, -0.15, 0)
/** Along the middle of the tail, from the hips to the tip. It is held high, as we now know from its bones. */
export const TAIL: Point[] = [[-1.02, 2.03, 0], [-1.5, 1.97, 0], [-1.95, 1.95, 0], [-2.42, 2.0, 0]]

// Joints of the right side. The hind legs are much longer than the front ones.
export const HIP: Point = [-0.46, 1.98, 0.3]
export const KNEE: Point = [-0.27, 1.53, 0.42]
export const ANKLE: Point = [-0.54, 1.2, 0.43]
export const SOLE: Point = [-0.5, TABLE.y + 0.077, 0.43]
export const SHOULDER: Point = [0.4, 1.64, 0.29]
export const ELBOW: Point = [0.27, 1.34, 0.43]
export const WRIST: Point = [0.43, 1.13, 0.41]
export const PALM: Point = [0.47, TABLE.y + 0.074, 0.41]
export const TOES = spreadToes(SOLE, 0.155, [-0.75, 0, 0.75])
export const FINGERS = spreadToes(PALM, 0.135, [-0.9, -0.3, 0.3, 0.9])

export const body = (): Field => melt(0.09, melt(0.15, trunk(), head()), hindLeg(), foreLeg())

/** An arch that is highest at the hips. */
function trunk(): Field {
  return melt(
    0.26,
    egg([-0.46, 2.0, 0], 0.5, 0.45, 0.4),
    egg([-0.02, 1.84, 0], 0.62, 0.47, 0.43),
    egg([0.4, 1.68, 0], 0.4, 0.38, 0.35),
    limb([0.45, 1.7, 0], [0.85, 1.75, 0], 0.29, 0.22),
    limb([0.85, 1.75, 0], [1.2, 1.83, 0], 0.22, 0.2),
    limb([-0.7, 2.05, 0], TAIL[0], 0.32, 0.25),
    limb(TAIL[0], TAIL[1], 0.25, 0.17),
    limb(TAIL[1], TAIL[2], 0.17, 0.115),
    limb(TAIL[2], TAIL[3], 0.115, 0.07),
  )
}

/** Long and low, with round cheeks. */
function head(): Field {
  return melt(
    0.1 * H,
    egg(SKULL, 0.25 * H, 0.21 * H, 0.2 * H),
    limb(onHead(0.08, -0.03, 0), onHead(0.42, -0.07, 0), 0.165 * H, 0.095 * H),
    box(onHead(0.28, -0.1, 0), [0.24 * H, 0.075 * H, 0.1 * H], 0.06 * H),
    mirror(limb(onHead(0.06, 0.13, 0.11), onHead(0.2, 0.115, 0.115), 0.07 * H, 0.055 * H)),
    mirror(ball(onHead(0.02, -0.1, 0.13), 0.1 * H)),
  )
}

function hindLeg(): Field {
  const thigh = [egg([-0.45, 1.96, 0.28], 0.32, 0.42, 0.19), limb([-0.42, 1.85, 0.34], KNEE, 0.23, 0.15)]
  const shin = [limb(KNEE, ANKLE, 0.145, 0.1), limb(ANKLE, SOLE, 0.105, 0.125)]
  return mirror(melt(0.05, melt(0.13, ...thigh, ...shin), foot(SOLE, 0.155), ...TOES.map((toe) => limb(SOLE, toe, 0.066, 0.06))))
}

function foreLeg(): Field {
  const upper = [egg([0.4, 1.66, 0.25], 0.23, 0.29, 0.16), limb(SHOULDER, ELBOW, 0.165, 0.125)]
  const lower = [limb(ELBOW, WRIST, 0.122, 0.09), limb(WRIST, PALM, 0.092, 0.11)]
  return mirror(melt(0.05, melt(0.11, ...upper, ...lower), foot(PALM, 0.135), ...FINGERS.map((toe) => limb(PALM, toe, 0.058, 0.052))))
}

const foot = ([x, , z]: Point, r: number): Field => egg([x, TABLE.y + 0.068, z], r, 0.08, r * 0.95)

export const beak = (): Field =>
  melt(0.06 * H, egg(onHead(0.44, -0.075, 0), 0.115 * H, 0.085 * H, 0.094 * H), egg(onHead(0.505, -0.135, 0), 0.05 * H, 0.06 * H, 0.056 * H))

/** The jaw, measured from its hinge. */
export const jaw = (): Field =>
  melt(0.07 * H, ball([0.03 * H, -0.01 * H, 0], 0.105 * H), limb([0.05 * H, -0.035 * H, 0], [0.4 * H, -0.035 * H, 0], 0.09 * H, 0.06 * H))

export const lowerBeak = (): Field => egg([0.41 * H, -0.035 * H, 0], 0.115 * H, 0.05 * H, 0.074 * H)
