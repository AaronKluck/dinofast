import type { Vector3 } from 'three'
import type { Point } from '../../sculpt/fields'
import { carried, middleJoint, pitched, restingAt, SIDES, toVector, type BoneSpec, type Joints, type Side } from '../parts/rig'
import { ease, pulse } from '../racer'
import { ANKLE, ELBOW, FINGERS, HIP, KNEE, onHead, PALM, SHOULDER, SKULL, SOLE, TAIL_TIP, TOES, WRIST } from './body'

type Middle = 'hips' | 'chest' | 'skull' | 'nose' | 'tail' | 'tailTip'
type Paired = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | 'shoulder' | 'elbow' | 'wrist' | 'palm' | 'finger'
export type Joint = Middle | `${Side}-${Paired}`

const MIDDLE: Record<Middle, Point> = {
  hips: [-0.58, 1.84, 0],
  chest: [0.4, 1.78, 0],
  skull: [SKULL[0] - 0.12, SKULL[1] - 0.03, 0],
  nose: onHead(0.7, -0.2, 0),
  tail: [-1.4, 1.76, 0],
  tailTip: TAIL_TIP,
}
const PAIRED: Record<Paired, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[1],
  shoulder: SHOULDER, elbow: ELBOW, wrist: WRIST, palm: PALM, finger: FINGERS[1],
}
export const REST: Joints<Joint> = restingAt(MIDDLE, PAIRED)

export const BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.46], ['chest', 'skull', 0.34], ['skull', 'nose', 0.3], ['hips', 'tail', 0.32], ['tail', 'tailTip', 0.18],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.22], [`${s}-knee`, `${s}-ankle`, 0.15], [`${s}-ankle`, `${s}-sole`, 0.13], [`${s}-sole`, `${s}-toe`, 0.14],
    [`${s}-shoulder`, `${s}-elbow`, 0.18], [`${s}-elbow`, `${s}-wrist`, 0.13], [`${s}-wrist`, `${s}-palm`, 0.12], [`${s}-palm`, `${s}-finger`, 0.13],
  ]),
]

/** What he is doing at a moment of the charge, each from 0 to 1. */
export interface Charge {
  /** Sitting back with the head high, bellowing. */
  back: number
  /** Head down, horns first. */
  ram: number
  /** Throwing the head up at the end, to toss whatever is on the horns. */
  toss: number
  /** Up and down with the bumps while racing along. */
  shake: number
}

export function charge(since: number): Charge {
  const ram = pulse([0.36, 0.56], [2.05, 2.25], since)
  return {
    back: pulse([0, 0.28], [0.34, 0.52], since),
    ram,
    toss: pulse([2.05, 2.27], [2.4, 3.0], since),
    shake: ram * ease(0.56, 0.7, since) * Math.sin(since * 27),
  }
}

export function pose(time: number, now: Charge): Joints<Joint> {
  const joints = { ...REST }
  bendSpine(joints, now, Math.sin(time * 1.9) * 0.012)
  swingTail(joints, now, Math.sin(time * 1.6) * 0.13)
  for (const side of SIDES) plantLegs(joints, side)
  return joints
}

function bendSpine(joints: Joints<Joint>, { back, ram, toss, shake }: Charge, breath: number): void {
  const step = (from: Joint, to: Joint, angle: number) =>
    (joints[to] = pitched(REST[to].clone().sub(REST[from]), angle).add(joints[from]))
  const [x, y] = [0.2 * ram - 0.22 * back + 0.05 * toss, 0.06 * ram - 0.17 * back + 0.015 * shake + breath]
  joints.hips = REST.hips.clone().add(toVector([x, y, 0]))
  step('hips', 'chest', 0.2 * back - 0.16 * ram + 0.12 * toss + breath * 0.5)
  step('chest', 'skull', 0.3 * back - 0.33 * ram + 0.4 * toss - breath + 0.02 * shake)
  step('skull', 'nose', 0.3 * back - 0.45 * ram + 0.34 * toss - breath * 2 + 0.03 * shake)
}

/** The tail sticks out straight behind him while he charges. */
function swingTail(joints: Joints<Joint>, { back, ram, toss, shake }: Charge, sway: number): void {
  const lift = 0.25 * back - 0.34 * ram + 0.1 * toss
  const loose = sway * (1 - 0.8 * ram)
  joints.tail = pitched(REST.tail.clone().sub(REST.hips), lift).add(joints.hips).add(toVector([0, 0, loose * 0.5]))
  joints.tailTip = pitched(REST.tailTip.clone().sub(REST.tail), lift * 1.5 + shake * 0.12).add(joints.tail).add(toVector([0, 0, loose * 1.6]))
}

/** The feet stay in their pans. Elbows and knees bend to fit. */
function plantLegs(joints: Joints<Joint>, side: Side): void {
  const rest = (name: Paired): Vector3 => REST[`${side}-${name}`]
  const bend = (top: Paired, middle: Paired, end: Paired) => {
    const at = carried(REST, joints, rest(top), 'hips', 'chest')
    joints[`${side}-${top}`] = at
    joints[`${side}-${middle}`] = middleJoint(at, rest(end), [rest(top), rest(middle), rest(end)])
  }
  bend('hip', 'knee', 'ankle')
  bend('shoulder', 'elbow', 'wrist')
}
