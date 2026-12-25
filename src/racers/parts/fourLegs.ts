import type { Vector3 } from 'three'
import { carried, middleJoint, SIDES, type Joints, type Side } from './rig'

/** The joints of one side of a dino that walks on four legs. */
export type LegJoint = 'hip' | 'knee' | 'ankle' | 'sole' | 'toe' | 'shoulder' | 'elbow' | 'wrist' | 'palm' | 'finger'
type Joint = 'hips' | 'chest' | `${Side}-${LegJoint}`

/** Each leg's top, which goes along with the trunk, the joint that bends, and the one that stays where it is. */
const LEGS: [top: LegJoint, middle: LegJoint, end: LegJoint][] = [['hip', 'knee', 'ankle'], ['shoulder', 'elbow', 'wrist']]

/** Keeps the feet where they are when the trunk moves, by bending the elbows and knees to fit. */
export function plantLegs(rest: Joints<Joint>, joints: Joints<Joint>): void {
  for (const side of SIDES) {
    for (const leg of LEGS) {
      const [top, middle, end] = leg.map((name) => `${side}-${name}` as Joint)
      const still: [Vector3, Vector3, Vector3] = [rest[top], rest[middle], rest[end]]
      joints[top] = carried(rest, joints, rest[top], 'hips', 'chest')
      joints[middle] = middleJoint(joints[top], rest[end], still)
    }
  }
}
