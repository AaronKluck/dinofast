import type { Point } from '../../sculpt/fields'
import { plantLegs, type LegJoint } from '../parts/fourLegs'
import { pitched, restingAt, SIDES, toVector, yawed, type BoneSpec, type Joints, type Side } from '../parts/rig'
import type { Edge } from '../parts/trail'
import { ease, pulse } from '../racer'
import { ANKLE, ELBOW, FINGERS, HIP, KNEE, onHead, PALM, SHOULDER, SKULL, SOLE, TAIL, TOES, WRIST } from './body'

type Middle = 'hips' | 'chest' | 'neck' | 'skull' | 'nose' | 'tail0' | 'tail1' | 'tail2' | 'tail3'
export type Joint = Middle | `${Side}-${LegJoint}`

const MIDDLE: Record<Middle, Point> = {
  hips: [-0.48, 2.02, 0], chest: [0.38, 1.7, 0], neck: [0.8, 1.75, 0], skull: [SKULL[0] - 0.12, SKULL[1] - 0.02, 0], nose: onHead(0.5, -0.08, 0),
  tail0: TAIL[0], tail1: TAIL[1], tail2: TAIL[2], tail3: TAIL[3],
}
const LEGS: Record<LegJoint, Point> = {
  hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE, toe: TOES[1],
  shoulder: SHOULDER, elbow: ELBOW, wrist: WRIST, palm: PALM, finger: FINGERS[1],
}
export const REST: Joints<Joint> = restingAt(MIDDLE, LEGS)

export const BONES: BoneSpec<Joint>[] = [
  ['hips', 'chest', 0.44], ['chest', 'neck', 0.28], ['neck', 'skull', 0.22], ['skull', 'nose', 0.25],
  ['hips', 'tail0', 0.32], ['tail0', 'tail1', 0.21], ['tail1', 'tail2', 0.15], ['tail2', 'tail3', 0.1],
  ...SIDES.flatMap((s): BoneSpec<Joint>[] => [
    [`${s}-hip`, `${s}-knee`, 0.21], [`${s}-knee`, `${s}-ankle`, 0.13], [`${s}-ankle`, `${s}-sole`, 0.12], [`${s}-sole`, `${s}-toe`, 0.13],
    [`${s}-shoulder`, `${s}-elbow`, 0.15], [`${s}-elbow`, `${s}-wrist`, 0.11], [`${s}-wrist`, `${s}-palm`, 0.1], [`${s}-palm`, `${s}-finger`, 0.11],
  ]),
]

/** The parts of the tail, with how much of the bend each one makes, and how many seconds it is behind the hips. */
const WHIP: [from: Joint, to: Joint, bend: number, late: number][] = [
  ['hips', 'tail0', 0.18, 0], ['tail0', 'tail1', 0.45, 0.02], ['tail1', 'tail2', 0.75, 0.04], ['tail2', 'tail3', 1, 0.06],
]
/** How much of a swing the floor makes, and how much the tail does by bending. */
const [BY_FLOOR, BY_TAIL] = [0.5, 0.6]

/** Where the tail points while it whacks something at `target`: away from it first, then around and just past it. */
function swing(since: number, target: number): number {
  const side = target < 0 ? -1 : 1
  // Something straight behind needs a wider sweep to look like a whack.
  const [away, past] = [-1.05 * side, target + (1.1 - 0.3 * Math.abs(target)) * side]
  const whack = away * ease(0, 0.17, since) + (past - away) * ease(0.17, 0.42, since)
  return whack * (1 - ease(0.62, 1.35, since))
}

export const floorTurn = (since: number, target: number): number => BY_FLOOR * swing(since, target)

export function pose(time: number, since: number, target: number): Joints<Joint> {
  const joints = { ...REST }
  bendSpine(joints, swing(since, target), pulse([0.02, 0.17], [0.2, 0.36], since), pulse([0.2, 0.4], [0.6, 1.2], since), time)
  bendTail(joints, time, since, target)
  plantLegs(REST, joints)
  return joints
}

/** Crouches, then leans into the swing. The head turns back to look at whoever gets it. */
function bendSpine(joints: Joints<Joint>, turn: number, crouch: number, strike: number, time: number): void {
  const breath = Math.sin(time * 1.8) * 0.012
  const step = (from: Joint, to: Joint, up: number, look: number) =>
    (joints[to] = yawed(pitched(REST[to].clone().sub(REST[from]), up), -look * turn).add(joints[from]))
  joints.hips = REST.hips.clone().add(toVector([0.05 * crouch, breath - 0.16 * crouch + 0.05 * strike, -0.1 * turn]))
  step('hips', 'chest', breath - 0.04 * strike, 0.1)
  step('chest', 'neck', 0.12 * strike - breath, 0.35)
  step('neck', 'skull', 0.25 * strike + breath * 2, 0.6)
  step('skull', 'nose', 0.12 * strike - breath * 2, 0.85)
}

function bendTail(joints: Joints<Joint>, time: number, since: number, target: number): void {
  for (const [from, to, bend, late] of WHIP) {
    const sway = Math.sin(time * 1.5 - late * 20) * 0.16
    const angle = bend * (BY_TAIL * swing(since - late, target) + sway)
    joints[to] = yawed(REST[to].clone().sub(REST[from]), angle).add(joints[from])
  }
}

/** Where the end of the tail is, measured from the car. */
export function tailEdge(time: number, since: number, target: number): Edge {
  const joints = pose(time, since, target)
  const reach = joints.tail3.clone().sub(joints.tail2)
  const ends = [joints.tail2, joints.tail3.clone().addScaledVector(reach, 0.35)]
  return ends.map((p) => yawed(p, floorTurn(since, target))) as Edge
}
