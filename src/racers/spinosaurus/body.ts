import { ball, dent, egg, limb, melt, mirror, type Field, type Point } from '../../sculpt/fields'
import { BENCH, HELM } from './boat'

/** The size of the head. */
export const H = 1.12
/** The middle of the skull. */
export const SKULL: Point = [1.08, 2.42, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(-0.03, -0.14, 0)
/** Points along the tail, from the hips to the tip, and how thick it is there. */
export const TAIL: Point[] = [[-0.45, 2.06, 0], [-1.15, 2.08, 0], [-1.9, 2.08, 0], [-2.6, 2.12, 0]]

// Joints of the right side. Its back legs were short for its size, and its arms long and strong.
export const HIP: Point = [-0.24, 1.96, 0.25]
export const KNEE: Point = [0.12, 1.66, 0.34]
export const ANKLE: Point = [-0.28, 1.38, 0.32]
export const SOLE: Point = [-0.05, BENCH.y + 0.09, 0.32]
export const SHOULDER: Point = [0.5, 1.86, 0.25]
export const ELBOW: Point = [0.48, 1.52, 0.4]
export const HAND: Point = [HELM.x - 0.05, HELM.y + 0.05, HELM.r]
export const TOES: Point[] = [-0.11, 0, 0.11].map((side) => [0.25 - Math.abs(side) * 0.6, BENCH.y + 0.045, SOLE[2] + side])
export const FINGERS: Point[] = [-0.055, 0.005, 0.065].map((up) => [HELM.x + 0.04, HELM.y + up, HELM.r + 0.05])

export const body = (): Field => melt(0.06, melt(0.09, melt(0.15, trunk(), head()), leg()), arm())

/** The jaw, measured from its hinge. It is long, and wider again at the end. */
export const jaw = (): Field =>
  melt(
    0.05 * H,
    ball([0.02 * H, -0.02 * H, 0], 0.11 * H),
    limb([0.05 * H, -0.03 * H, 0], [0.6 * H, -0.045 * H, 0], 0.085 * H, 0.052 * H),
    limb([0.6 * H, -0.045 * H, 0], [0.98 * H, -0.005 * H, 0], 0.052 * H, 0.062 * H),
  )

function trunk(): Field {
  return melt(
    0.2,
    egg([-0.28, 2.02, 0], 0.4, 0.3, 0.27),
    limb([-0.2, 1.98, 0], [0.4, 1.92, 0], 0.29, 0.31),
    limb([0.42, 1.95, 0], [0.74, 2.14, 0], 0.27, 0.2),
    limb([0.74, 2.14, 0], [SKULL[0] - 0.1, SKULL[1] - 0.04, 0], 0.2, 0.17),
    limb(TAIL[0], TAIL[1], 0.26, 0.17),
    limb(TAIL[1], TAIL[2], 0.17, 0.1),
    limb(TAIL[2], TAIL[3], 0.1, 0.045),
  )
}

/** Long and narrow like a crocodile's, for catching fish, with a small bony crest in front of the eyes. */
function head(): Field {
  const snout = melt(
    0.05 * H,
    limb(onHead(0.1, -0.02, 0), onHead(0.6, -0.065, 0), 0.145 * H, 0.072 * H),
    limb(onHead(0.6, -0.065, 0), onHead(0.8, -0.075, 0), 0.072 * H, 0.062 * H),
    ball(onHead(0.95, -0.075, 0), 0.085 * H),
  )
  const skull = melt(
    0.09 * H,
    egg(SKULL, 0.26 * H, 0.195 * H, 0.18 * H),
    snout,
    limb(onHead(0.2, 0.13, 0), onHead(0.4, 0.075, 0), 0.045 * H, 0.03 * H),
    mirror(limb(onHead(0.0, 0.12, 0.11), onHead(0.2, 0.1, 0.1), 0.06 * H, 0.05 * H)),
    mirror(ball(onHead(-0.07, -0.07, 0.11), 0.11 * H)),
  )
  return dent(0.05 * H, skull, mirror(egg(onHead(0.36, 0.0, 0.135), 0.1 * H, 0.04 * H, 0.04 * H)))
}

function leg(): Field {
  const thigh = [egg([-0.24, 1.92, 0.25], 0.26, 0.28, 0.17), limb(HIP, KNEE, 0.2, 0.12)]
  const shin = [limb(KNEE, ANKLE, 0.115, 0.075), limb(ANKLE, SOLE, 0.075, 0.08)]
  const toes = TOES.map((tip) => limb([SOLE[0] + 0.02, SOLE[1] - 0.015, SOLE[2] + (tip[2] - SOLE[2]) * 0.45], tip, 0.06, 0.044))
  return mirror(melt(0.05, melt(0.1, ...thigh, ...shin), ...toes))
}

function arm(): Field {
  const fingers = FINGERS.map((tip) => limb([HELM.x - 0.05, tip[1] + 0.01, HELM.r + 0.045], tip, 0.036, 0.032))
  return mirror(melt(0.05, limb(SHOULDER, ELBOW, 0.125, 0.085), limb(ELBOW, HAND, 0.085, 0.066), ...fingers))
}
