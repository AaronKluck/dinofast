import type { Vector3 } from 'three'
import { carried, middleJoint, pitched, SIDES, type Side } from './rig'

type Limb = 'hip' | 'knee' | 'ankle' | 'sole' | 'shoulder' | 'elbow' | 'hand'
/** The joints of a dino that stands on two legs and holds on with its hands. */
type Standing = Record<'hips' | 'chest' | `${Side}-${Limb}`, Vector3>

/** Hands and toes stay where they are, and knees and elbows bend to fit the hips and chest. `lift` raises the heels, as an angle. */
export function plantLimbs(rest: Standing, joints: Standing, lift: number): void {
  for (const side of SIDES) {
    const at = (limb: Limb) => rest[`${side}-${limb}`]
    const hip = carried(rest, joints, at('hip'), 'hips', 'chest')
    const shoulder = carried(rest, joints, at('shoulder'), 'hips', 'chest')
    const ankle = pitched(at('ankle').clone().sub(at('sole')), -lift).add(at('sole'))
    joints[`${side}-hip`] = hip
    joints[`${side}-ankle`] = ankle
    joints[`${side}-knee`] = middleJoint(hip, ankle, [at('hip'), at('knee'), at('ankle')])
    joints[`${side}-shoulder`] = shoulder
    joints[`${side}-elbow`] = middleJoint(shoulder, at('hand'), [at('shoulder'), at('elbow'), at('hand')])
  }
}
