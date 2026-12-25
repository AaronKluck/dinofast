import { Vector3 } from 'three'
import type { Point } from '../../sculpt/fields'
import { carried, middleJoint, pitched, restingAt, SIDES, toVector, type BoneSpec, type Joints, type Side } from '../parts/rig'
import { ease, pulse } from '../racer'
import { ANKLE, ARM, CREST_TIP, HIP, KNEE, onHead, SKULL, SOLE, TAIL_TIP, TOES } from './body'

type Middle = 'hips' | 'chest' | 'neck' | 'skull' | 'nose' | 'crest' | 'tailTip'
/** The arm is a chain, from `arm0` at the shoulder to `arm5` at the tip of the wing. */
export const CHAIN = ['arm0', 'arm1', 'arm2', 'arm3', 'arm4', 'arm5'] as const
type Paired = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | (typeof CHAIN)[number]
export type Joint = Middle | `${Side}-${Paired}`

const MIDDLE: Record<Middle, Point> = {
  hips: [-0.42, 1.88, 0], chest: [0.16, 2.09, 0], neck: [0.42, 2.36, 0], skull: [SKULL[0] - 0.04, SKULL[1] - 0.06, 0],
  nose: onHead(0.6, -0.05, 0), crest: CREST_TIP, tailTip: TAIL_TIP,
}
const PAIRED: Record<Paired, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[1],
  arm0: ARM[0], arm1: ARM[1], arm2: ARM[2], arm3: ARM[3], arm4: ARM[4], arm5: ARM[5],
}
export const REST: Joints<Joint> = restingAt(MIDDLE, PAIRED)

export const BODY_BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.3], ['chest', 'neck', 0.17], ['neck', 'skull', 0.14], ['skull', 'nose', 0.2], ['skull', 'crest', 0.15], ['hips', 'tailTip', 0.14],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.11], [`${s}-knee`, `${s}-ankle`, 0.07], [`${s}-ankle`, `${s}-sole`, 0.06], [`${s}-sole`, `${s}-toe`, 0.07],
  ]),
]
export const ARM_BONES: BoneSpec<Joint>[] = SIDES.flatMap((s) =>
  CHAIN.slice(1).map((name, i): BoneSpec<Joint> => [`${s}-${CHAIN[i]}`, `${s}-${name}`, 0.1]),
)

/** Which way each part of the right arm points when the wing is spread, and how much later than the shoulder it flaps. */
const SPREAD: [Vector3, number][] = [
  [new Vector3(-0.3, 0.2, 0.93), 0], [new Vector3(0.45, 0.1, 0.88), 0.02], [new Vector3(0.02, 0.05, 1), 0.04],
  [new Vector3(-0.22, 0.02, 0.97), 0.07], [new Vector3(-0.5, -0.03, 0.87), 0.1],
]

/** What he is doing at a moment of the flight. */
export interface Flight {
  /** From 0 (folded) to 1 (spread). */
  open: number
  crouch: number
  /** How far he stretches out in the air, from 0 to 1. */
  soar: number
  /** The angle of the wings: up if positive. `late` is for the parts that follow. */
  flap(late: number): number
}

/** How far the car is above the ground. It bounces a little when it lands. */
export const height = (since: number): number =>
  3 * ease(0.42, 1.2, since) * (1 - ease(3.15, 3.8, since)) + 0.12 * pulse([3.8, 3.9], [3.9, 4.02], since)

export function flight(since: number): Flight {
  const open = pulse([0.06, 0.34], [3.55, 4.0], since)
  // Two big beats to get up, and small ones after that.
  const beat = (t: number) => 0.62 * Math.cos(((t - 0.32) / 0.5) * Math.PI * 2) * Math.exp(-Math.max(0, t - 0.32) * 1.5) + 0.09 * Math.sin(t * 5.5)
  return {
    open,
    crouch: pulse([0.02, 0.3], [0.36, 0.5], since) + 0.6 * pulse([3.75, 3.85], [3.9, 4.2], since),
    soar: pulse([0.4, 0.75], [3.2, 3.8], since),
    flap: (late) => open * (0.1 + beat(since - late)),
  }
}

export function pose(time: number, now: Flight): Joints<Joint> {
  const joints = { ...REST }
  bendSpine(joints, now, time)
  for (const side of SIDES) {
    holdPerch(joints, side)
    moveArm(joints, side, now)
  }
  return joints
}

function bendSpine(joints: Joints<Joint>, { crouch, soar }: Flight, time: number): void {
  const breath = Math.sin(time * 2.3) * 0.01
  const step = (from: Joint, to: Joint, angle: number) => (joints[to] = pitched(REST[to].clone().sub(REST[from]), angle).add(joints[from]))
  joints.hips = REST.hips.clone().add(toVector([0.05 * crouch - 0.02 * soar, breath - 0.13 * crouch + 0.12 * soar, 0]))
  step('hips', 'chest', breath - 0.12 * crouch - 0.24 * soar)
  step('chest', 'neck', 0.1 * crouch - 0.42 * soar - breath)
  step('neck', 'skull', 0.15 * crouch - 0.5 * soar)
  const nod = 0.22 * crouch - 0.02 * soar + Math.sin(time * 1.1) * 0.03
  step('skull', 'nose', nod)
  step('skull', 'crest', nod)
  step('hips', 'tailTip', 0.3 * crouch - 0.25 * soar + Math.sin(time * 2.9) * 0.05)
}

/** The feet never let go. */
function holdPerch(joints: Joints<Joint>, side: Side): void {
  const [hip, knee, ankle] = [`${side}-hip`, `${side}-knee`, `${side}-ankle`] as const
  joints[hip] = carried(REST, joints, REST[hip], 'hips', 'chest')
  joints[knee] = middleJoint(joints[hip], REST[ankle], [REST[hip], REST[knee], REST[ankle]])
}

/** Swings every part of the arm from where it is when folded to where it is when spread. Its length never changes. */
function moveArm(joints: Joints<Joint>, side: Side, { open, flap }: Flight): void {
  const out = side === 'right' ? 1 : -1
  const shoulder: Joint = `${side}-arm0`
  joints[shoulder] = carried(REST, joints, REST[shoulder], 'hips', 'chest')
  // Folded, the hand stays on the handlebar, even when the shoulder moves.
  let at = REST[shoulder].clone().lerp(joints[shoulder], open)
  SPREAD.forEach(([direction, late], i) => {
    const [from, to] = [REST[`${side}-${CHAIN[i]}`], REST[`${side}-${CHAIN[i + 1]}`]]
    const folded = to.clone().sub(from)
    const spread = direction.clone().applyAxisAngle(new Vector3(1, 0, 0), -flap(late))
    spread.z *= out
    at = at.clone().addScaledVector(folded.clone().normalize().lerp(spread, open).normalize(), folded.length())
    joints[`${side}-${CHAIN[i + 1]}`] = at
  })
}
