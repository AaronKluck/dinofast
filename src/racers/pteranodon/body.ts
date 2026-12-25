import { ball, box, dent, egg, limb, melt, mirror, turned, type Field, type Point } from '../../sculpt/fields'
import { GRIP, PERCH } from './car'

/** The size of the head. A real Pteranodon's head was longer than its body, so this can be close to 1. */
export const H = 1.1
/** The middle of the skull. */
export const SKULL: Point = [0.62, 2.62, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(0.05, -0.1, 0)
export const CREST_TIP = onHead(-0.95, 0.56, 0)
export const TAIL_TIP: Point = [-0.98, 1.72, 0]

// Joints of the right side.
export const HIP: Point = [-0.38, 1.88, 0.17]
export const KNEE: Point = [-0.12, 1.67, 0.3]
export const ANKLE: Point = [-0.4, 1.47, 0.29]
export const SOLE: Point = [PERCH.x - 0.02, PERCH.y + 0.065, 0.28]
export const TOES: Point[] = [-0.085, 0, 0.085].map((side) => [PERCH.x + 0.095, PERCH.y - 0.005, SOLE[2] + side])

/**
 * The right arm, from the shoulder to the tip of the wing, when it is folded.
 * The wing hangs on one enormous finger, which folds back from the knuckle. The other three fingers hold the handlebar.
 */
export const ARM: Point[] = [
  [0.17, 2.08, 0.23],
  [-0.08, 1.86, 0.42],
  [0.3, 1.64, 0.48],
  [GRIP.x - 0.02, GRIP.y + 0.07, GRIP.z],
  [-0.24, 1.86, 0.56],
  [-0.98, 2.28, 0.6],
]
/** How thick the arm is at each of those points. */
export const ARM_THICK = [0.105, 0.075, 0.062, 0.056, 0.04, 0.012]
export const FINGERS: Point[] = [-0.055, 0, 0.055].map((side) => [GRIP.x + 0.055, GRIP.y - 0.005, GRIP.z + side])

export const body = (): Field => melt(0.07, melt(0.13, trunk(), head()), leg())

function trunk(): Field {
  return melt(
    0.18,
    turned(0.32, [-0.08, 1.99, 0], egg([-0.08, 1.99, 0], 0.46, 0.27, 0.25)),
    egg([0.1, 2.05, 0], 0.27, 0.27, 0.26),
    limb([0.18, 2.12, 0], [0.42, 2.36, 0], 0.18, 0.13),
    limb([0.42, 2.36, 0], [0.56, 2.56, 0], 0.13, 0.135),
    limb([-0.45, 1.88, 0], TAIL_TIP, 0.15, 0.04),
  )
}

/** A small skull with a long blade of bone behind it. The beak is a part of its own. */
function head(): Field {
  const crest = [limb(onHead(0.02, 0.12, 0), onHead(-0.36, 0.33, 0), 0.13 * H, 0.1 * H), limb(onHead(-0.36, 0.33, 0), CREST_TIP, 0.1 * H, 0.05 * H)]
  const flat = mirror((x, y, z) => melt(0.05, ...crest)(x, y, z * 1.55) * 0.8)
  const hollows = mirror(egg(onHead(0.32, 0.03, 0.155), 0.1 * H, 0.045 * H, 0.045 * H))
  const skull = melt(
    0.1 * H,
    egg(SKULL, 0.23 * H, 0.185 * H, 0.165 * H),
    limb(onHead(0.08, -0.01, 0), onHead(0.42, -0.02, 0), 0.155 * H, 0.105 * H),
    mirror(limb(onHead(0.04, 0.11, 0.09), onHead(0.2, 0.1, 0.09), 0.06 * H, 0.045 * H)),
    mirror(ball(onHead(-0.04, -0.09, 0.09), 0.09 * H)),
  )
  return dent(0.05 * H, melt(0.09 * H, skull, flat), hollows)
}

function leg(): Field {
  const thigh = [egg([-0.34, 1.86, 0.16], 0.19, 0.2, 0.12), limb(HIP, KNEE, 0.12, 0.08)]
  const shin = [limb(KNEE, ANKLE, 0.078, 0.055), limb(ANKLE, SOLE, 0.056, 0.06)]
  return mirror(melt(0.04, melt(0.07, ...thigh, ...shin), ...TOES.map((toe) => limb([SOLE[0], SOLE[1], toe[2]], toe, 0.042, 0.034))))
}

/** Long, thin and pointed, without any teeth: that is what the name Pteranodon means. */
export const beak = (): Field =>
  melt(
    0.06 * H,
    box(onHead(0.42, -0.02, 0), [0.1 * H, 0.085 * H, 0.085 * H], 0.06 * H),
    limb(onHead(0.42, 0, 0), onHead(1.18, -0.115, 0), 0.105 * H, 0.026 * H),
  )

/** The lower beak, measured from its hinge. */
export const lowerBeak = (): Field =>
  melt(0.05 * H, ball([0.02 * H, -0.02 * H, 0], 0.09 * H), limb([0.05 * H, -0.03 * H, 0], [1.02 * H, -0.05 * H, 0], 0.075 * H, 0.024 * H))
