import type { Vector3 } from 'three'
import type { Point } from '../../sculpt/fields'
import { middleJoint, pitched, toVector, type BoneSpec, type Joints } from '../parts/rig'
import { both } from '../parts/shapes'
import { pulse } from '../racer'
import { ANKLE, ELBOW, FINGERS, H, HAND, HIP, KNEE, SHOULDER, SKULL, SOLE, TAIL_TIP, TOES } from './body'

type Side = 'left' | 'right'
type Middle = 'hips' | 'chest' | 'skull' | 'nose' | 'tail' | 'tailTip'
type Paired = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | 'shoulder' | 'elbow' | 'hand' | 'finger'
export type Joint = Middle | `${Side}-${Paired}`

const SIDES: Side[] = ['left', 'right']
const MIDDLE: Record<Middle, Point> = {
  hips: [-0.5, 2.15, 0],
  chest: [0.3, 1.78, 0],
  skull: [SKULL[0] - 0.2, SKULL[1] - 0.04, 0],
  nose: [SKULL[0] + 0.9 * H, SKULL[1] - 0.04, 0],
  tail: [-1.5, 2.21, 0],
  tailTip: [TAIL_TIP, 2.5, 0],
}
const PAIRED: Record<Paired, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[1][1],
  shoulder: SHOULDER, elbow: ELBOW, hand: HAND, finger: FINGERS[0][1],
}

export const REST = Object.fromEntries([
  ...Object.entries(MIDDLE).map(([name, at]) => [name, toVector(at)]),
  ...Object.entries(PAIRED).flatMap(([name, at]) => both(at).map((p, i) => [`${SIDES[i]}-${name}`, toVector(p)])),
]) as Joints<Joint>

export const BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.42], ['chest', 'skull', 0.36], ['skull', 'nose', 0.4], ['hips', 'tail', 0.36], ['tail', 'tailTip', 0.2],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.24], [`${s}-knee`, `${s}-ankle`, 0.14], [`${s}-ankle`, `${s}-sole`, 0.1], [`${s}-sole`, `${s}-toe`, 0.12],
    [`${s}-shoulder`, `${s}-elbow`, 0.12], [`${s}-elbow`, `${s}-hand`, 0.08], [`${s}-hand`, `${s}-finger`, 0.07],
  ]),
]

/** Where all the joints are: crouch back, then throw everything forward over the handlebars. */
export function pose(time: number, since: number): Joints<Joint> {
  const back = pulse([0, 0.3], [0.32, 0.48], since)
  const lunge = pulse([0.32, 0.54], [0.85, 1.5], since)
  const joints = { ...REST }
  bendSpine(joints, back, lunge, Math.sin(time * 2.1) * 0.012)
  swingTail(joints, back, lunge, Math.sin(time * 1.5) * 0.12)
  for (const side of SIDES) plantLimbs(joints, side, lunge)
  return joints
}

function bendSpine(joints: Joints<Joint>, back: number, lunge: number, breath: number): void {
  const step = (from: Joint, to: Joint, angle: number) =>
    (joints[to] = pitched(REST[to].clone().sub(REST[from]), angle).add(joints[from]))
  joints.hips = REST.hips.clone().add(toVector([0.7 * lunge - 0.18 * back, 0.15 * lunge - 0.1 * back + breath, 0]))
  step('hips', 'chest', 0.12 * back - 0.25 * lunge + breath)
  step('chest', 'skull', 0.3 * back - 0.7 * lunge - breath)
  step('skull', 'nose', 0.3 * back - 0.22 * lunge)
}

/** The tail goes up when the head goes down, for balance. */
function swingTail(joints: Joints<Joint>, back: number, lunge: number, sway: number): void {
  const lift = 0.15 * back - 0.3 * lunge
  joints.tail = pitched(REST.tail.clone().sub(REST.hips), lift).add(joints.hips).add(toVector([0, 0, sway * 0.4]))
  joints.tailTip = pitched(REST.tailTip.clone().sub(REST.tail), lift * 1.6).add(joints.tail).add(toVector([0, 0, sway * 1.4]))
}

/** Hands and toes stay where they are, so the heels lift, and knees and elbows bend to fit. */
function plantLimbs(joints: Joints<Joint>, side: Side, lunge: number): void {
  const rest = (name: Paired): Vector3 => REST[`${side}-${name}`]
  const hip = carried(joints, rest('hip'), 'hips', 'chest')
  const shoulder = carried(joints, rest('shoulder'), 'hips', 'chest')
  const ankle = pitched(rest('ankle').clone().sub(rest('sole')), -lunge).add(rest('sole'))
  joints[`${side}-hip`] = hip
  joints[`${side}-ankle`] = ankle
  joints[`${side}-knee`] = middleJoint(hip, ankle, [rest('hip'), rest('knee'), rest('ankle')])
  joints[`${side}-shoulder`] = shoulder
  joints[`${side}-elbow`] = middleJoint(shoulder, rest('hand'), [rest('shoulder'), rest('elbow'), rest('hand')])
}

/** Where a point goes that is fixed to the bone between two joints. */
function carried(joints: Joints<Joint>, point: Vector3, from: Joint, to: Joint): Vector3 {
  const before = REST[to].clone().sub(REST[from])
  const after = joints[to].clone().sub(joints[from])
  const angle = Math.atan2(after.y, after.x) - Math.atan2(before.y, before.x)
  return pitched(point.clone().sub(REST[from]), angle).add(joints[from])
}
