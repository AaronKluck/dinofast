import { ball, box, disc, egg, limb, melt, mirror, turned, type Field, type Point } from '../../sculpt/fields'
import { PAN } from './car'

/** The size of the head. A real Triceratops had one of the biggest heads of all land animals, so this is not much more than 1. */
export const H = 1.3
/** The middle of the skull. */
export const SKULL: Point = [1.08, 2.02, 0]
/** A place on the head, from the middle of the skull. */
export const onHead = (x: number, y: number, z: number): Point => [SKULL[0] + x * H, SKULL[1] + y * H, z * H]
export const HINGE = onHead(0.03, -0.3, 0)
export const TAIL_TIP: Point = [-2.3, 1.62, 0]

// Joints of the right side. Its elbows point back and its knees point forward.
export const HIP: Point = [-0.62, 1.78, 0.34]
export const KNEE: Point = [-0.46, 1.42, PAN.z]
export const ANKLE: Point = [-0.7, 1.16, PAN.z]
export const SOLE: Point = [PAN.back - 0.02, PAN.y + 0.08, PAN.z]
export const SHOULDER: Point = [0.46, 1.68, 0.34]
export const ELBOW: Point = [0.34, 1.38, PAN.z + 0.03]
export const WRIST: Point = [0.51, 1.14, PAN.z + 0.01]
export const PALM: Point = [PAN.front - 0.01, PAN.y + 0.075, PAN.z]

/** Short round toes, spread around the front of each foot: four at the back, and three with hooves at the front. */
const fan = ([x, , z]: Point, reach: number, angles: number[]): Point[] =>
  angles.map((a) => [x + Math.cos(a) * reach, PAN.y + 0.055, z + Math.sin(a) * reach * 0.95])
export const TOES = fan(SOLE, 0.165, [-0.95, -0.32, 0.32, 0.95])
export const FINGERS = fan(PALM, 0.15, [-0.8, 0, 0.8])

export const body = (): Field => melt(0.1, trunk(), hindLeg(), foreLeg())

function trunk(): Field {
  return melt(
    0.26,
    egg([-0.58, 1.84, 0], 0.52, 0.45, 0.43),
    egg([-0.05, 1.77, 0], 0.72, 0.47, 0.5),
    egg([0.42, 1.76, 0], 0.42, 0.42, 0.4),
    limb([0.45, 1.82, 0], [1.0, 1.98, 0], 0.37, 0.3),
    limb([-0.85, 1.86, 0], [-1.5, 1.74, 0], 0.32, 0.19),
    limb([-1.5, 1.74, 0], TAIL_TIP, 0.19, 0.045),
  )
}

function hindLeg(): Field {
  const thigh = [egg([-0.6, 1.76, 0.33], 0.33, 0.42, 0.21), limb([-0.58, 1.66, 0.38], KNEE, 0.24, 0.165)]
  const shin = [limb(KNEE, ANKLE, 0.16, 0.115), limb(ANKLE, SOLE, 0.118, 0.14)]
  return mirror(melt(0.05, melt(0.13, ...thigh, ...shin), foot(SOLE, 0.17), ...TOES.map((toe) => limb(SOLE, toe, 0.07, 0.062))))
}

function foreLeg(): Field {
  const upper = [egg([0.45, 1.68, 0.3], 0.26, 0.33, 0.19), limb(SHOULDER, ELBOW, 0.19, 0.14)]
  const lower = [limb(ELBOW, WRIST, 0.14, 0.1), limb(WRIST, PALM, 0.102, 0.125)]
  return mirror(melt(0.05, melt(0.12, ...upper, ...lower), foot(PALM, 0.15), ...FINGERS.map((toe) => limb(PALM, toe, 0.066, 0.058))))
}

const foot = ([x, , z]: Point, r: number): Field => egg([x, PAN.y + 0.07, z], r, 0.085, r * 0.95)

/** How the frill leans back, and how far its sides sweep back. */
export const FRILL = { at: onHead(-0.3, 0.4, 0), lean: 0.72, tall: 0.55 * H, wide: 0.66 * H, sweep: 0.42 }

/** Skull, snout and frill. */
export function head(): Field {
  return melt(0.05 * H, melt(0.13 * H, ...snout(), ...face()), frill())
}

const snout = (): Field[] => [
  limb(onHead(0.1, -0.07, 0), onHead(0.55, -0.17, 0), 0.23 * H, 0.15 * H),
  box(onHead(0.34, -0.2, 0), [0.34 * H, 0.13 * H, 0.14 * H], 0.09 * H),
  limb(onHead(0.36, 0.02, 0), onHead(0.58, -0.06, 0), 0.085 * H, 0.08 * H),
  mirror(ball(onHead(0.6, -0.16, 0.09), 0.07 * H)),
]

/** Skull, the lumps that the brow horns grow from, and cheeks that end in a point. */
const face = (): Field[] => [
  egg(SKULL, 0.31 * H, 0.27 * H, 0.26 * H),
  mirror(limb(onHead(0.06, 0.17, 0.15), onHead(0.13, 0.25, 0.165), 0.12 * H, 0.09 * H)),
  mirror(limb(onHead(0.02, -0.12, 0.18), onHead(-0.1, -0.31, 0.31), 0.13 * H, 0.05 * H)),
]

/** A thin shield that curves back at the sides. */
function frill(): Field {
  const { at, lean, tall, wide, sweep } = FRILL
  const plate = turned(lean, at, disc(at, 0.06 * H, tall, wide))
  return (x, y, z) => plate(x + sweep * z * z, y, z) * 0.85
}

/** A place on the frill's edge. `angle` is 0 at the top, and `out` is how far past the edge it is. */
export function frillEdge(angle: number, out: number): Point {
  const { at, lean, tall, wide, sweep } = FRILL
  const [up, z] = [Math.cos(angle) * (tall + out), Math.sin(angle) * (wide + out)]
  return [at[0] - Math.sin(lean) * up - sweep * z * z, at[1] + Math.cos(lean) * up, z]
}

/** The parrot-like beak at the end of the snout. */
export const beak = (): Field =>
  melt(
    0.06 * H,
    limb(onHead(0.6, -0.12, 0), onHead(0.77, -0.24, 0), 0.085 * H, 0.05 * H),
    limb(onHead(0.77, -0.24, 0), onHead(0.82, -0.43, 0), 0.05 * H, 0.012 * H),
    box(onHead(0.67, -0.24, 0), [0.1 * H, 0.1 * H, 0.068 * H], 0.045 * H),
  )

/** The jaw, measured from its hinge. */
export const jaw = (): Field =>
  melt(
    0.08 * H,
    ball([0.02 * H, 0, 0], 0.15 * H),
    limb([0.05 * H, -0.04 * H, 0], [0.5 * H, -0.09 * H, 0], 0.13 * H, 0.08 * H),
  )

export const lowerBeak = (): Field =>
  melt(0.05 * H, limb([0.5 * H, -0.095 * H, 0], [0.66 * H, -0.07 * H, 0], 0.066 * H, 0.042 * H), limb([0.66 * H, -0.07 * H, 0], [0.73 * H, -0.015 * H, 0], 0.042 * H, 0.014 * H))
