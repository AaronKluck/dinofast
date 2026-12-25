import { ball, box, dent, egg, limb, melt, mirror, type Field, type Point } from '../../sculpt/fields'
import { GRIP, PLATE } from './car'

/** The size of the head. 1 would be about right for a real T. rex this long. */
export const H = 1.32
/** The middle of the skull. */
export const SKULL: Point = [0.98 - (H - 1) * 0.1, 2.04 + (H - 1) * 0.3, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(0.02, -0.21, 0)
export const TAIL_TIP = -2.72

// Joints of the right side. Dinosaurs stand on their toes, so the ankle is the one high up at the back.
export const HIP: Point = [-0.4, 2.05, 0.36]
export const KNEE: Point = [-0.12, 1.66, PLATE.z + 0.01]
export const ANKLE: Point = [-0.5, 1.34, PLATE.z]
export const SOLE: Point = [-0.24, PLATE.y + 0.11, PLATE.z]
export const SHOULDER: Point = [0.46, 1.57, 0.31]
export const ELBOW: Point = [0.52, 1.27, 0.43]
export const HAND: Point = [GRIP.x - 0.045, GRIP.y + 0.045, GRIP.z]

/** Toes and fingers of the right side, each from its base to its tip. */
export const TOES: [Point, Point][] = [-0.125, 0, 0.125].map((side) => [
  [-0.22, PLATE.y + 0.08, PLATE.z + side * 0.4],
  [0.09 - Math.abs(side) * 0.7, PLATE.y + 0.052, PLATE.z + side],
])
/** Curled over the front axle. T. rex had only two on each hand. */
export const FINGERS: [Point, Point][] = [-0.045, 0.045].map((side) => [
  [GRIP.x - 0.02, GRIP.y + 0.065, GRIP.z + side],
  [GRIP.x + 0.07, GRIP.y + 0.02, GRIP.z + side * 1.15],
])

export const body = (): Field => melt(0.07, melt(0.1, melt(0.17, trunk(), head()), leg()), arm())

/** The jaw, measured from its hinge. */
export const jaw = (): Field =>
  melt(
    0.08 * H,
    box([0.42 * H, -0.06 * H, 0], [0.42 * H, 0.075 * H, 0.145 * H], 0.07 * H),
    box([0.2 * H, -0.05 * H, 0], [0.24 * H, 0.08 * H, 0.185 * H], 0.075 * H),
    ball([0.02 * H, -0.03 * H, 0], 0.17 * H),
  )

function trunk(): Field {
  const neck = 0.29 * H ** 0.5
  return melt(
    0.24,
    egg([-0.5, 2.17, 0], 0.48, 0.4, 0.36),
    limb([-0.35, 2.06, 0], [0.32, 1.76, 0], 0.36, 0.42),
    limb([0.32, 1.8, 0], [0.58, 1.94, 0], 0.37, neck),
    limb([0.58, 1.94, 0], [SKULL[0] - 0.14, SKULL[1] - 0.02, 0], neck, 0.25 * H),
    limb([-0.7, 2.18, 0], [-1.35, 2.2, 0], 0.36, 0.25),
    limb([-1.35, 2.2, 0], [-2.05, 2.29, 0], 0.25, 0.145),
    limb([-2.05, 2.29, 0], [TAIL_TIP, 2.5, 0], 0.145, 0.035),
  )
}

function head(): Field {
  // Real T. rex skulls have a hollow in front of each eye.
  const hollows = mirror(egg(onHead(0.47, 0.03, 0.235), 0.15 * H, 0.075 * H, 0.06 * H))
  return dent(0.09 * H, melt(0.11 * H, ...snout(), ...face()), hollows)
}

/** Tall and narrow, wider at the back, with a ridge on top and bumps for the nose. */
const snout = (): Field[] => [
  box(onHead(0.4, 0.01, 0), [0.5 * H, 0.2 * H, 0.165 * H], 0.1 * H),
  box(onHead(0.18, -0.03, 0), [0.32 * H, 0.18 * H, 0.22 * H], 0.1 * H),
  limb(onHead(0.42, 0.19, 0), onHead(0.72, 0.16, 0), 0.06 * H, 0.05 * H),
  mirror(ball(onHead(0.8, 0.11, 0.08), 0.06 * H)),
]

/** Skull, eyebrows and cheeks. */
const face = (): Field[] => [
  egg(SKULL, 0.34 * H, 0.31 * H, 0.29 * H),
  mirror(limb(onHead(0.02, 0.22, 0.17), onHead(0.26, 0.225, 0.155), 0.085 * H, 0.075 * H)),
  mirror(ball(onHead(-0.05, -0.08, 0.19), 0.16 * H)),
]

function leg(): Field {
  const thigh = [egg([-0.42, 2.06, 0.34], 0.35, 0.42, 0.23), limb([-0.36, 2.0, 0.4], KNEE, 0.26, 0.16)]
  const shin = [limb(KNEE, ANKLE, 0.155, 0.085), ball([-0.25, 1.54, PLATE.z], 0.145), limb(ANKLE, SOLE, 0.088, 0.095)]
  return mirror(melt(0.07, melt(0.13, ...thigh, ...shin), ...TOES.map(([a, b]) => limb(a, b, 0.07, 0.05))))
}

function arm(): Field {
  const fingers = FINGERS.map(([a, b]) => limb(a, b, 0.036, 0.032))
  return mirror(melt(0.05, limb(SHOULDER, ELBOW, 0.125, 0.08), limb(ELBOW, HAND, 0.082, 0.062), ...fingers))
}
