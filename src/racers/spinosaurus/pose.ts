import type { Point } from '../../sculpt/fields'
import { pitched, restingAt, SIDES, toVector, type BoneSpec, type Joints, type Side } from '../parts/rig'
import { plantLimbs } from '../parts/twoLegs'
import { pulse } from '../racer'
import { ANKLE, ELBOW, FINGERS, HAND, HIP, KNEE, onHead, SHOULDER, SKULL, SOLE, TAIL, TOES } from './body'

type Middle = 'hips' | 'chest' | 'neck' | 'skull' | 'nose' | 'tail1' | 'tail2' | 'tail3'
type Paired = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | 'shoulder' | 'elbow' | 'hand' | 'finger'
export type Joint = Middle | `${Side}-${Paired}`

const MIDDLE: Record<Middle, Point> = {
  hips: [-0.32, 2.03, 0], chest: [0.4, 1.94, 0], neck: [0.75, 2.15, 0], skull: [SKULL[0] - 0.14, SKULL[1] - 0.05, 0],
  nose: onHead(0.95, -0.08, 0), tail1: TAIL[1], tail2: TAIL[2], tail3: TAIL[3],
}
const PAIRED: Record<Paired, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[1],
  shoulder: SHOULDER, elbow: ELBOW, hand: HAND, finger: FINGERS[1],
}
export const REST: Joints<Joint> = restingAt(MIDDLE, PAIRED)

export const BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.36], ['chest', 'neck', 0.25], ['neck', 'skull', 0.19], ['skull', 'nose', 0.28],
  ['hips', 'tail1', 0.26], ['tail1', 'tail2', 0.17], ['tail2', 'tail3', 0.12],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.18], [`${s}-knee`, `${s}-ankle`, 0.1], [`${s}-ankle`, `${s}-sole`, 0.08], [`${s}-sole`, `${s}-toe`, 0.09],
    [`${s}-shoulder`, `${s}-elbow`, 0.12], [`${s}-elbow`, `${s}-hand`, 0.08], [`${s}-hand`, `${s}-finger`, 0.06],
  ]),
]

/** Lifts his tail high, then rears back and slaps it down. */
export function pose(time: number, since: number): Joints<Joint> {
  const ready = pulse([0, 0.28], [0.3, 0.44], since)
  const slap = pulse([0.32, 0.48], [0.75, 1.25], since)
  const joints = { ...REST }
  bendSpine(joints, ready, slap, Math.sin(time * 2) * 0.012)
  swingTail(joints, ready, slap, time)
  plantLimbs(REST, joints, 0)
  return joints
}

function bendSpine(joints: Joints<Joint>, ready: number, slap: number, breath: number): void {
  const step = (from: Joint, to: Joint, angle: number) => (joints[to] = pitched(REST[to].clone().sub(REST[from]), angle).add(joints[from]))
  joints.hips = REST.hips.clone().add(toVector([0.1 * ready - 0.12 * slap, breath - 0.06 * ready - 0.1 * slap, 0]))
  step('hips', 'chest', breath - 0.16 * ready + 0.22 * slap)
  step('chest', 'neck', 0.25 * slap - 0.25 * ready - breath)
  step('neck', 'skull', 0.3 * slap - 0.3 * ready)
  step('skull', 'nose', 0.3 * slap - 0.12 * ready + breath)
}

/** The end of the tail follows a bit later, like a whip. */
function swingTail(joints: Joints<Joint>, ready: number, slap: number, time: number): void {
  const lift = 0.36 * slap - 0.5 * ready
  const names = ['hips', 'tail1', 'tail2', 'tail3'] as const
  names.slice(1).forEach((to, i) => {
    const from = names[i]
    const sway = Math.sin(time * 1.6 - i * 0.7) * 0.05 * (i + 1)
    joints[to] = pitched(REST[to].clone().sub(REST[from]), lift * (1 + i * 0.1)).add(joints[from]).add(toVector([0, 0, sway]))
  })
}
