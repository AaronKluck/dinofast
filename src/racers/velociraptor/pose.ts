import { MathUtils } from 'three'
import type { Point } from '../../sculpt/fields'
import { pitched, restingAt, SIDES, toVector, type BoneSpec, type Joints, type Side } from '../parts/rig'
import { plantLimbs } from '../parts/twoLegs'
import { pulse } from '../racer'
import { ANKLE, ELBOW, FINGERS, HAND, HIP, KNEE, onHead, SHOULDER, SKULL, SOLE, TAIL_TIP, TOES } from './body'

type Middle = 'hips' | 'chest' | 'neck' | 'skull' | 'nose' | 'tail' | 'tailTip'
type Paired = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | 'shoulder' | 'elbow' | 'hand' | 'finger'
export type Joint = Middle | `${Side}-${Paired}`

const MIDDLE: Record<Middle, Point> = {
  hips: [-0.28, 1.8, 0], chest: [0.32, 1.73, 0], neck: [0.63, 1.96, 0], skull: [SKULL[0] - 0.14, SKULL[1] - 0.05, 0],
  nose: onHead(0.8, -0.04, 0), tail: [-1.05, 1.9, 0], tailTip: TAIL_TIP,
}
const PAIRED: Record<Paired, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[0],
  shoulder: SHOULDER, elbow: ELBOW, hand: HAND, finger: FINGERS[1],
}
export const REST: Joints<Joint> = restingAt(MIDDLE, PAIRED)

export const BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.27], ['chest', 'neck', 0.19], ['neck', 'skull', 0.15], ['skull', 'nose', 0.26], ['hips', 'tail', 0.2], ['tail', 'tailTip', 0.12],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.15], [`${s}-knee`, `${s}-ankle`, 0.08], [`${s}-ankle`, `${s}-sole`, 0.06], [`${s}-sole`, `${s}-toe`, 0.07],
    [`${s}-shoulder`, `${s}-elbow`, 0.08], [`${s}-elbow`, `${s}-hand`, 0.06], [`${s}-hand`, `${s}-finger`, 0.05],
  ]),
]

/** When the car is in the air, in seconds since the power was used. */
export const AIR = [0.32, 1.3] as const
const HIGHEST = 3.3

/** How far the car is above the ground: up fast, over the prey, down fast, and a small bounce. */
export function height(since: number): number {
  // From -1 when it leaves the ground to 1 when it lands.
  const u = MathUtils.clamp(MathUtils.mapLinear(since, ...AIR, -1, 1), -1, 1)
  return HIGHEST * (1 - u ** 4) + 0.16 * pulse([1.3, 1.4], [1.4, 1.52], since)
}

/** How much longer the spring is than when it is squeezed together. It pushes off the ground, then dangles and wobbles. */
export function springStretch(since: number): number {
  const t = Math.max(0, since - 0.38)
  const dangling = 0.6 + 0.45 * Math.cos(t * 24) * Math.exp(-t * 3)
  return pulse([0.1, 0.26], [0.95, 1.2], since) * Math.min(0.1 + height(since), dangling)
}

/** Sneaks down, then stretches out in the air. */
export function pose(time: number, since: number): Joints<Joint> {
  const crouch = pulse([0, 0.24], [0.3, 0.42], since) + 0.8 * pulse([1.24, 1.36], [1.42, 1.75], since)
  const leap = pulse([0.3, 0.5], [1.05, 1.35], since)
  const joints = { ...REST }
  bendSpine(joints, crouch, leap, Math.sin(time * 2.6) * 0.012)
  swingTail(joints, crouch, leap, time)
  plantLimbs(REST, joints, 0.75 * leap)
  return joints
}

function bendSpine(joints: Joints<Joint>, crouch: number, leap: number, breath: number): void {
  const step = (from: Joint, to: Joint, angle: number) => (joints[to] = pitched(REST[to].clone().sub(REST[from]), angle).add(joints[from]))
  joints.hips = REST.hips.clone().add(toVector([0.3 * leap - 0.12 * crouch, 0.24 * leap - 0.24 * crouch + breath, 0]))
  step('hips', 'chest', 0.06 * crouch + 0.02 * leap + breath)
  step('chest', 'neck', -0.5 * crouch - 0.35 * leap - breath)
  step('neck', 'skull', -0.75 * crouch - 0.5 * leap)
  step('skull', 'nose', 0.1 * crouch - 0.22 * leap - breath * 2)
}

/** Up for balance when he crouches, and whipping in the air. */
function swingTail(joints: Joints<Joint>, crouch: number, leap: number, time: number): void {
  const [lift, sway] = [-0.3 * crouch - 0.12 * leap, Math.sin(time * 1.9) * 0.1 + Math.sin(time * 11) * 0.12 * leap]
  joints.tail = pitched(REST.tail.clone().sub(REST.hips), lift).add(joints.hips).add(toVector([0, 0, sway * 0.4]))
  joints.tailTip = pitched(REST.tailTip.clone().sub(REST.tail), lift * 1.5).add(joints.tail).add(toVector([0, 0, sway * 1.4]))
}
