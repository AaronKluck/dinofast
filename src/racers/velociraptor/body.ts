import { ball, box, dent, egg, limb, melt, mirror, type Field, type Point } from '../../sculpt/fields'
import { DECK, GRIP } from './car'

/** The size of the head. */
export const H = 1.12
/** The middle of the skull. */
export const SKULL: Point = [0.98, 2.34, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(-0.02, -0.13, 0)
export const TAIL_TIP: Point = [-2.05, 2.02, 0]

// Joints of the right side. Dinosaurs stand on their toes, so the ankle is the one high up at the back.
const FOOT_Z = 0.24
export const HIP: Point = [-0.24, 1.76, 0.18]
export const KNEE: Point = [0.12, 1.43, 0.27]
export const ANKLE: Point = [-0.3, 1.14, 0.25]
export const SOLE: Point = [-0.06, DECK.y + 0.075, FOOT_Z]
export const SHOULDER: Point = [0.42, 1.66, 0.19]
export const ELBOW: Point = [0.34, 1.35, 0.33]
export const HAND: Point = [GRIP.x - 0.04, GRIP.y + 0.045, GRIP.z]

/** The two toes that he stands on. */
export const TOES: Point[] = [[0.2, DECK.y + 0.038, FOOT_Z - 0.005], [0.15, DECK.y + 0.038, FOOT_Z + 0.105]]
/** The inner toe never touched the ground, to keep its huge claw sharp. */
export const RAISED_TOE: Point = [0.09, DECK.y + 0.15, FOOT_Z - 0.095]
export const FINGERS: Point[] = [-0.058, 0, 0.058].map((side) => [GRIP.x + 0.05, GRIP.y + 0.005, GRIP.z + side])

export const body = (): Field => melt(0.05, melt(0.07, melt(0.12, trunk(), head()), leg()), arm())

/** The jaw, measured from its hinge. */
export const jaw = (): Field =>
  melt(
    0.06 * H,
    limb([0.05 * H, -0.03 * H, 0], [0.76 * H, -0.015 * H, 0], 0.075 * H, 0.045 * H),
    box([0.36 * H, -0.02 * H, 0], [0.36 * H, 0.045 * H, 0.085 * H], 0.04 * H),
    ball([0.02 * H, -0.02 * H, 0], 0.1 * H),
  )

/** Slim, with a neck like an S and a stiff tail. */
function trunk(): Field {
  return melt(
    0.16,
    egg([-0.26, 1.8, 0], 0.32, 0.24, 0.2),
    limb([-0.2, 1.76, 0], [0.32, 1.72, 0], 0.22, 0.24),
    limb([0.34, 1.74, 0], [0.6, 1.9, 0], 0.21, 0.15),
    limb([0.6, 1.9, 0], [0.68, 2.12, 0], 0.15, 0.13),
    limb([0.68, 2.12, 0], [SKULL[0] - 0.1, SKULL[1] - 0.03, 0], 0.13, 0.14),
    limb([-0.42, 1.82, 0], [-1.05, 1.9, 0], 0.19, 0.1),
    limb([-1.05, 1.9, 0], TAIL_TIP, 0.1, 0.045),
  )
}

/** Long and low, with a snout that dips in the middle and turns up at the end. */
function head(): Field {
  const hollows = mirror(egg(onHead(0.38, 0.0, 0.135), 0.12 * H, 0.05 * H, 0.045 * H))
  const skull = melt(
    0.08 * H,
    egg(SKULL, 0.25 * H, 0.185 * H, 0.175 * H),
    limb(onHead(0.1, -0.01, 0), onHead(0.5, -0.045, 0), 0.145 * H, 0.088 * H),
    limb(onHead(0.5, -0.045, 0), onHead(0.76, -0.02, 0), 0.088 * H, 0.078 * H),
    mirror(limb(onHead(0.02, 0.12, 0.11), onHead(0.24, 0.1, 0.105), 0.055 * H, 0.05 * H)),
    mirror(ball(onHead(-0.06, -0.06, 0.1), 0.1 * H)),
  )
  return dent(0.06 * H, skull, hollows)
}

function leg(): Field {
  const thigh = [egg([-0.22, 1.72, 0.18], 0.22, 0.27, 0.14), limb(HIP, KNEE, 0.17, 0.095)]
  const shin = [limb(KNEE, ANKLE, 0.092, 0.056), limb(ANKLE, SOLE, 0.056, 0.062)]
  const toes = [...TOES, RAISED_TOE].map((tip) => limb([SOLE[0], SOLE[1], (SOLE[2] + tip[2]) / 2], tip, 0.046, 0.036))
  return mirror(melt(0.04, melt(0.08, ...thigh, ...shin), ...toes))
}

function arm(): Field {
  const fingers = FINGERS.map((tip) => limb([GRIP.x - 0.03, GRIP.y + 0.058, tip[2]], tip, 0.032, 0.028))
  return mirror(melt(0.04, limb(SHOULDER, ELBOW, 0.09, 0.06), limb(ELBOW, HAND, 0.06, 0.05), ...fingers))
}
